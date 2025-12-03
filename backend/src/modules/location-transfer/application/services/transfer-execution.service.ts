import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { ShipTransferDto } from '../../presentation/dtos/location-transfer/ship-transfer.dto';
import { ReceiveTransferDto } from '../../presentation/dtos/location-transfer/receive-transfer.dto';
import { LocationTransferResponseDto } from '../../presentation/dtos/location-transfer/location-transfer-response.dto';
import { InventoryCostingService } from '../../../inventory-costing/application/services/inventory-costing.service';
import { StockService } from '../../../inventory/application/services/stock.service';
import { TransferStatus, TransactionType, Prisma } from '@prisma/client';
import { TransferMapper } from '../utils/transfer-mapper.util';

/**
 * Service for handling transfer execution (shipping and receiving)
 */
@Injectable()
export class TransferExecutionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly costingService: InventoryCostingService,
    private readonly stockService: StockService,
  ) {}

  /**
   * Ship a transfer (move stock from source location)
   */
  async ship(
    transferId: string,
    dto: ShipTransferDto,
    userId: string,
  ): Promise<LocationTransferResponseDto> {
    const transfer = await this.prisma.locationTransfer.findUnique({
      where: { id: transferId },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            lotItems: {
              include: {
                lot: { select: { id: true, quantity: true, productId: true, locationId: true } },
              },
            },
          },
        },
        sourceLocation: { select: { id: true, name: true } },
        destinationLocation: { select: { id: true, name: true } },
      },
    });

    if (!transfer) {
      throw new NotFoundException(`Transfer with ID "${transferId}" not found`);
    }

    if (transfer.status !== TransferStatus.APPROVED && transfer.status !== TransferStatus.PENDING) {
      throw new BadRequestException(
        `Cannot ship transfer. Current status: ${transfer.status}. Only APPROVED or PENDING (if no approval required) transfers can be shipped.`,
      );
    }

    // If approval was required, ensure it's approved
    if (transfer.requiresApproval && transfer.status !== TransferStatus.APPROVED) {
      throw new BadRequestException('Transfer must be approved before shipping');
    }

    // Execute transfer in transaction
    const updated = await this.prisma.$transaction(async (tx) => {
      // Update transfer status
      const updatedTransfer = await tx.locationTransfer.update({
        where: { id: transferId },
        data: {
          status: TransferStatus.SHIPPED,
          shippedById: userId,
          shippedDate: dto.shippedDate ? new Date(dto.shippedDate) : new Date(),
          trackingNumber: dto.trackingNumber,
          carrier: dto.carrier,
          estimatedArrival: dto.estimatedArrival ? new Date(dto.estimatedArrival) : null,
        },
      });

      // Process each item - update transfer item costs
      for (const item of transfer.items) {
        // Get product to determine costing method
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
          select: { costingMethod: true },
        });

        if (!product) {
          throw new NotFoundException(`Product with ID "${item.productId}" not found`);
        }

        // Calculate cost using costing service
        // If lots were specified during transfer creation, use them for SPECIFIC_ID
        // Otherwise, use the product's costing method to auto-select lots
        const lotIds = item.lotItems && item.lotItems.length > 0
          ? item.lotItems.map((lotItem) => lotItem.lotId)
          : undefined;

        let costingResult;
        try {
          // If SPECIFIC_ID and lots were specified, use them
          // Otherwise, use the product's costing method (FEFO/FIFO/LIFO/etc.)
          if (product.costingMethod === 'SPECIFIC_ID' && lotIds && lotIds.length > 0) {
            costingResult = await this.costingService.calculateCOGS(
              item.productId,
              transfer.sourceLocationId,
              item.quantity,
              product.costingMethod,
              lotIds,
            );
          } else if (product.costingMethod === 'SPECIFIC_ID' && (!lotIds || lotIds.length === 0)) {
            // SPECIFIC_ID requires manual lot selection, but none provided
            // Fall back to FEFO for cost calculation
            costingResult = await this.costingService.calculateCOGS(
              item.productId,
              transfer.sourceLocationId,
              item.quantity,
              'FEFO',
            );
          } else {
            // Use product's costing method (FEFO, FIFO, LIFO, etc.)
            costingResult = await this.costingService.calculateCOGS(
              item.productId,
              transfer.sourceLocationId,
              item.quantity,
              product.costingMethod,
            );
          }
        } catch (error: any) {
          // If costing fails (e.g., no lots available), set costs to null
          // The transfer can still proceed, but costs won't be calculated
          console.warn(`Failed to calculate COGS for product ${item.productId}:`, error.message);
          costingResult = {
            totalCost: null,
            unitCost: null,
            lotBreakdown: [],
          };
        }

        // Update transfer item with cost
        await tx.locationTransferItem.update({
          where: { id: item.id },
          data: {
            unitCost: costingResult.unitCost ? new Prisma.Decimal(costingResult.unitCost) : null,
            totalCost: costingResult.totalCost ? new Prisma.Decimal(costingResult.totalCost) : null,
          },
        });
      }

      return updatedTransfer;
    });

    // Decrease stock at source location using StockService
    // StockService handles lot updates, inventory updates, and transactions
    for (const item of transfer.items) {
      // Get product to determine if we need lot selection
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
        select: { costingMethod: true },
      });

      if (!product) {
        throw new NotFoundException(`Product with ID "${item.productId}" not found`);
      }

      // If lots were specified during transfer creation, use them
      // Otherwise, auto-select lots based on product's costing method
      const lotItems = item.lotItems && item.lotItems.length > 0
        ? item.lotItems.map((li) => ({
            lotId: li.lotId,
            quantity: li.quantity,
          }))
        : undefined;

      // Determine lot selection strategy
      // If lots were manually specified, use MANUAL
      // Otherwise, use the product's costing method (FEFO, FIFO, LIFO)
      let lotSelection: 'FEFO' | 'FIFO' | 'LIFO' | 'MANUAL';
      if (lotItems && lotItems.length > 0) {
        lotSelection = 'MANUAL';
      } else {
        // Map costing method to lot selection strategy
        // SPECIFIC_ID requires manual lot selection, so we'll use FEFO as fallback
        if (product.costingMethod === 'SPECIFIC_ID') {
          // If SPECIFIC_ID but no lots specified, we can't proceed
          // This should have been caught during transfer creation, but handle gracefully
          lotSelection = 'FEFO'; // Fallback to FEFO
        } else {
          // Map costing method to lot selection
          const costingToLotSelection: Record<string, 'FEFO' | 'FIFO' | 'LIFO'> = {
            FEFO: 'FEFO',
            FIFO: 'FIFO',
            LIFO: 'LIFO',
            WEIGHTED_AVERAGE: 'FEFO', // Use FEFO for weighted average costing
            STANDARD_COST: 'FEFO', // Use FEFO for standard costing
          };
          lotSelection = costingToLotSelection[product.costingMethod] || 'FEFO';
        }
      }

      try {
        await this.stockService.decreaseStock(
          item.productId,
          transfer.sourceLocationId,
          item.quantity,
          {
            userId,
            reason: `Transfer ${transfer.transferNumber} to ${transfer.destinationLocation.name}`,
            referenceId: transfer.id,
            lotSelection,
            lotItems,
          },
        );
      } catch (error: any) {
        // If stock decrease fails due to no lots, provide a clearer error message
        if (error.message?.includes('No available lots found') || error.message?.includes('no available lots')) {
          throw new BadRequestException(
            `Cannot ship transfer: No available lots found for product ${item.productId} at source location. ` +
            `Please ensure lots exist and have available quantity, or specify lots when creating the transfer.`
          );
        }
        throw error;
      }
    }

    // Fetch full transfer for response
    return this.getById(transferId);
  }

  /**
   * Receive a transfer (add stock to destination location)
   */
  async receive(
    transferId: string,
    dto: ReceiveTransferDto,
    userId: string,
  ): Promise<LocationTransferResponseDto> {
    const transfer = await this.prisma.locationTransfer.findUnique({
      where: { id: transferId },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            lotItems: {
              include: {
                lot: { select: { id: true, lotNumber: true, quantity: true } },
              },
            },
          },
        },
        sourceLocation: { select: { id: true, name: true } },
        destinationLocation: { select: { id: true, name: true } },
      },
    });

    if (!transfer) {
      throw new NotFoundException(`Transfer with ID "${transferId}" not found`);
    }

    if (transfer.status !== TransferStatus.SHIPPED && transfer.status !== TransferStatus.IN_TRANSIT) {
      throw new BadRequestException(
        `Cannot receive transfer. Current status: ${transfer.status}. Only SHIPPED or IN_TRANSIT transfers can be received.`,
      );
    }

    // Validate received quantities
    for (const receiveItem of dto.items) {
      const transferItem = transfer.items.find((item) => item.id === receiveItem.transferItemId);
      if (!transferItem) {
        throw new NotFoundException(
          `Transfer item with ID "${receiveItem.transferItemId}" not found`,
        );
      }

      if (receiveItem.receivedQuantity > transferItem.quantity) {
        throw new BadRequestException(
          `Received quantity (${receiveItem.receivedQuantity}) cannot exceed requested quantity (${transferItem.quantity}) for item ${transferItem.product.sku}`,
        );
      }

      // Validate lot quantities if provided
      if (receiveItem.lots && receiveItem.lots.length > 0) {
        const totalLotQuantity = receiveItem.lots.reduce(
          (sum, lot) => sum + lot.receivedQuantity,
          0,
        );
        if (totalLotQuantity !== receiveItem.receivedQuantity) {
          throw new BadRequestException(
            `Lot received quantities (${totalLotQuantity}) must sum to item received quantity (${receiveItem.receivedQuantity})`,
          );
        }
      }
    }

    // Execute receipt in transaction
    const updated = await this.prisma.$transaction(async (tx) => {
      let allItemsReceived = true;
      let someItemsReceived = false;

      // Process each received item
      for (const receiveItem of dto.items) {
        const transferItem = transfer.items.find((item) => item.id === receiveItem.transferItemId)!;

        // Update received quantity
        await tx.locationTransferItem.update({
          where: { id: receiveItem.transferItemId },
          data: {
            receivedQuantity: receiveItem.receivedQuantity,
          },
        });

        // Update lot received quantities if provided
        if (receiveItem.lots && receiveItem.lots.length > 0) {
          for (const receiveLot of receiveItem.lots) {
            await tx.locationTransferItemLot.update({
              where: { id: receiveLot.transferItemLotId },
              data: {
                receivedQuantity: receiveLot.receivedQuantity,
              },
            });
          }
        }

        // Stock will be increased using StockService after transaction

        // Check if all items are fully received
        if (receiveItem.receivedQuantity < transferItem.quantity) {
          allItemsReceived = false;
        }
        if (receiveItem.receivedQuantity > 0) {
          someItemsReceived = true;
        }
      }

      // Determine final status
      let finalStatus: TransferStatus;
      if (allItemsReceived) {
        finalStatus = TransferStatus.RECEIVED;
      } else if (someItemsReceived) {
        finalStatus = TransferStatus.PARTIAL;
      } else {
        finalStatus = TransferStatus.IN_TRANSIT;
      }

      // Update transfer status
      const updatedTransfer = await tx.locationTransfer.update({
        where: { id: transferId },
        data: {
          status: finalStatus,
          receivedById: userId,
          receivedDate: new Date(dto.receivedDate),
          receivedNotes: dto.receivedNotes,
        },
      });

      return updatedTransfer;
    });

    // Increase stock at destination location using StockService
    // StockService handles lot creation, inventory updates, and transactions
    for (const receiveItem of dto.items) {
      const transferItem = transfer.items.find((item) => item.id === receiveItem.transferItemId)!;
      
      // Prepare lots for StockService if provided
      let lots;
      if (receiveItem.lots && receiveItem.lots.length > 0) {
        // Get source lot information from transfer lot items
        lots = await Promise.all(
          receiveItem.lots.map(async (receiveLot) => {
            const transferLotItem = transferItem.lotItems.find(
              (li) => li.id === receiveLot.transferItemLotId,
            );
            
            if (transferLotItem) {
              // Get source lot details
              const sourceLot = await this.prisma.inventoryLot.findUnique({
                where: { id: transferLotItem.lotId },
                select: {
                  lotNumber: true,
                  expiryDate: true,
                  manufacturerLotNumber: true,
                  serialNumbers: true,
                  unitCost: true,
                },
              });

              return {
                lotNumber: sourceLot?.lotNumber || `TRANSFER-${transfer.transferNumber}`,
                quantity: receiveLot.receivedQuantity,
                expiryDate: sourceLot?.expiryDate
                  ? sourceLot.expiryDate.toISOString().split('T')[0]
                  : undefined,
                manufacturerLotNumber: sourceLot?.manufacturerLotNumber || undefined,
                serialNumbers: sourceLot?.serialNumbers
                  ? (sourceLot.serialNumbers as string[])
                  : undefined,
              };
            }
            return null;
          }),
        );
        lots = lots.filter((lot) => lot !== null) as any[];
      }

      await this.stockService.increaseStock(
        transferItem.productId,
        transfer.destinationLocationId,
        receiveItem.receivedQuantity,
        {
          userId,
          reason: `Transfer ${transfer.transferNumber} from ${transfer.sourceLocation?.name || 'source location'}`,
          referenceId: transfer.id,
          lots,
        },
      );
    }

    // Fetch full transfer for response
    return this.getById(transferId);
  }

  /**
   * Get transfer by ID (helper method)
   */
  private async getById(id: string): Promise<LocationTransferResponseDto> {
    const transfer = await this.prisma.locationTransfer.findUnique({
      where: { id },
      include: {
        sourceLocation: { select: { id: true, name: true } },
        destinationLocation: { select: { id: true, name: true } },
        requestedBy: { select: { id: true, firstName: true, lastName: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true } },
        shippedBy: { select: { id: true, firstName: true, lastName: true } },
        receivedBy: { select: { id: true, firstName: true, lastName: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            lotItems: {
              include: {
                lot: { select: { id: true, lotNumber: true } },
              },
            },
          },
        },
      },
    });

    if (!transfer) {
      throw new NotFoundException(`Transfer with ID "${id}" not found`);
    }

    return TransferMapper.mapToResponseDto(transfer);
  }
}

