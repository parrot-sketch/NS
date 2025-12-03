import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { TransactionType, Prisma } from '@prisma/client';
import { StockValidationService } from './stock-validation.service';
import { StockTransactionService } from './stock-transaction.service';
import { InventoryCostingService } from '../../../inventory-costing/application/services/inventory-costing.service';

export interface IncreaseStockOptions {
  userId: string;
  reason: string;
  referenceId?: string;
  unitCost?: number;
  lots?: Array<{
    lotNumber: string;
    quantity: number;
    expiryDate?: string;
    manufacturerLotNumber?: string;
    serialNumbers?: string[];
  }>;
  supplierName?: string;
  receiveId?: string;
}

export interface DecreaseStockOptions {
  userId: string;
  reason: string;
  referenceId?: string;
  lotSelection?: 'FEFO' | 'FIFO' | 'LIFO' | 'MANUAL';
  lotItems?: Array<{ lotId: string; quantity: number }>;
}

export interface ReserveStockOptions {
  userId: string;
  reason: string;
  referenceId: string;
}

export interface AdjustStockOptions {
  userId: string;
  reason: string;
  referenceId?: string;
  quantityBefore: number;
}

export interface StockOperationResult {
  success: boolean;
  newQuantity: number;
  newAvailableQuantity: number;
  newReservedQuantity: number;
  quantityChange: number;
  transactionId?: string;
}

/**
 * Core service for stock operations
 * Centralizes all stock increase/decrease/reserve/adjust operations
 */
@Injectable()
export class StockOperationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: StockValidationService,
    private readonly transactionService: StockTransactionService,
    private readonly costingService: InventoryCostingService,
  ) {}

  /**
   * Increase stock at a location (receive, adjustment, transfer receive)
   */
  async increaseStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: IncreaseStockOptions,
  ): Promise<StockOperationResult> {
    // Validate location and product
    const locationValidation = await this.validationService.validateLocation(locationId);
    if (!locationValidation.isValid) {
      throw new BadRequestException(locationValidation.error);
    }

    const productValidation = await this.validationService.validateProduct(productId);
    if (!productValidation.isValid) {
      throw new NotFoundException(productValidation.error);
    }

    // Validate stock operation against location configuration
    const operationValidation = await this.validationService.validateStockOperation(
      locationId,
      productId,
      quantity,
      'receive',
    );
    if (!operationValidation.isValid) {
      throw new BadRequestException(operationValidation.error);
    }

    // Get product for costing method
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { costingMethod: true },
    });

    // Execute in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Handle lots if provided
      if (options.lots && options.lots.length > 0) {
        const totalLotQuantity = options.lots.reduce((sum, lot) => sum + lot.quantity, 0);
        if (totalLotQuantity !== quantity) {
          throw new BadRequestException(
            `Lot quantities (${totalLotQuantity}) must sum to item quantity (${quantity})`,
          );
        }

        // Create/update lots
        for (const lotInfo of options.lots) {
          const existingLot = await tx.inventoryLot.findUnique({
            where: {
              productId_locationId_lotNumber: {
                productId,
                locationId,
                lotNumber: lotInfo.lotNumber,
              },
            },
          });

          const lotCost = (options.unitCost || 0) * lotInfo.quantity;

          if (existingLot) {
            // Update existing lot with weighted average cost
            const existingTotalCost = Number(existingLot.totalCost) || 0;
            const existingQuantity = existingLot.quantity;
            const newQuantity = existingQuantity + lotInfo.quantity;
            const newTotalCost = existingTotalCost + lotCost;
            const newUnitCost = newQuantity > 0 ? newTotalCost / newQuantity : options.unitCost || 0;

            await tx.inventoryLot.update({
              where: { id: existingLot.id },
              data: {
                quantity: { increment: lotInfo.quantity },
                availableQuantity: { increment: lotInfo.quantity },
                unitCost: newUnitCost,
                totalCost: newTotalCost,
                ...(lotInfo.expiryDate && { expiryDate: new Date(lotInfo.expiryDate) }),
                ...(lotInfo.manufacturerLotNumber && {
                  manufacturerLotNumber: lotInfo.manufacturerLotNumber,
                }),
                ...(lotInfo.serialNumbers && {
                  serialNumbers: [
                    ...((existingLot.serialNumbers as string[]) || []),
                    ...lotInfo.serialNumbers,
                  ],
                }),
              },
            });
          } else {
            // Create new lot
            await tx.inventoryLot.create({
              data: {
                productId,
                locationId,
                lotNumber: lotInfo.lotNumber,
                expiryDate: lotInfo.expiryDate ? new Date(lotInfo.expiryDate) : null,
                quantity: lotInfo.quantity,
                availableQuantity: lotInfo.quantity,
                reservedQuantity: 0,
                receivedDate: new Date(),
                receivedFrom: options.supplierName || null,
                receiveId: options.receiveId || null,
                manufacturerLotNumber: lotInfo.manufacturerLotNumber || null,
                serialNumbers: lotInfo.serialNumbers || null,
                unitCost: options.unitCost || 0,
                totalCost: lotCost,
              },
            });
          }
        }
      }

      // Get current inventory location for cost calculation
      const existingLocation = await tx.inventoryLocation.findUnique({
        where: {
          productId_locationId: {
            productId,
            locationId,
          },
        },
      });

      // Update InventoryLocation
      let newQuantity: number;
      let newAvailableQuantity: number;
      let newReservedQuantity: number;

      if (existingLocation && product?.costingMethod === 'WEIGHTED_AVERAGE' && options.unitCost) {
        // Calculate weighted average cost
        const existingQuantity = existingLocation.quantity;
        const existingTotalCost = Number(existingLocation.totalCost) || 0;
        const newTotalQuantity = existingQuantity + quantity;
        const newTotalCost = existingTotalCost + (options.unitCost * quantity);
        const newAverageCost = newTotalQuantity > 0 ? newTotalCost / newTotalQuantity : options.unitCost;

        await tx.inventoryLocation.update({
          where: {
            productId_locationId: {
              productId,
              locationId,
            },
          },
          data: {
            quantity: { increment: quantity },
            availableQuantity: { increment: quantity },
            averageCost: newAverageCost,
            totalCost: newTotalCost,
            lastCostUpdate: new Date(),
          },
        });

        newQuantity = newTotalQuantity;
        newAvailableQuantity = (existingLocation.availableQuantity || 0) + quantity;
        newReservedQuantity = existingLocation.reservedQuantity || 0;
      } else {
        // Create or update without average cost (for FIFO/FEFO/LIFO methods)
        const updated = await tx.inventoryLocation.upsert({
          where: {
            productId_locationId: {
              productId,
              locationId,
            },
          },
          create: {
            productId,
            locationId,
            quantity,
            availableQuantity: quantity,
            reservedQuantity: 0,
            ...(product?.costingMethod === 'WEIGHTED_AVERAGE' && options.unitCost && {
              averageCost: options.unitCost,
              totalCost: options.unitCost * quantity,
              lastCostUpdate: new Date(),
            }),
          },
          update: {
            quantity: { increment: quantity },
            availableQuantity: { increment: quantity },
          },
        });

        newQuantity = updated.quantity;
        newAvailableQuantity = updated.availableQuantity;
        newReservedQuantity = updated.reservedQuantity;
      }

      // Create inventory transaction
      await tx.inventoryTransaction.create({
        data: {
          productId,
          locationId,
          type: TransactionType.INBOUND,
          quantity,
          reason: options.reason,
          referenceId: options.referenceId,
          performedById: options.userId,
        },
      });

      return {
        success: true,
        newQuantity,
        newAvailableQuantity,
        newReservedQuantity,
        quantityChange: quantity,
      };
    });

    return result;
  }

  /**
   * Decrease stock at a location (dispatch, adjustment, transfer ship)
   */
  async decreaseStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: DecreaseStockOptions,
  ): Promise<StockOperationResult> {
    // Validate location and product
    const locationValidation = await this.validationService.validateLocation(locationId);
    if (!locationValidation.isValid) {
      throw new BadRequestException(locationValidation.error);
    }

    const productValidation = await this.validationService.validateProduct(productId);
    if (!productValidation.isValid) {
      throw new NotFoundException(productValidation.error);
    }

    // Validate stock availability
    const availability = await this.validationService.validateStockAvailability(
      productId,
      locationId,
      quantity,
    );
    if (!availability.isAvailable) {
      throw new BadRequestException(availability.error);
    }

    // Validate stock operation against location configuration
    const operationValidation = await this.validationService.validateStockOperation(
      locationId,
      productId,
      -quantity,
      'dispatch',
    );
    if (!operationValidation.isValid) {
      throw new BadRequestException(operationValidation.error);
    }

    // Get product for costing method
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { costingMethod: true },
    });

    // Execute in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Handle lot selection if needed
      let lotItems: Array<{ lotId: string; quantity: number }> = [];

      if (options.lotItems && options.lotItems.length > 0) {
        // Use provided lot items
        lotItems = options.lotItems;

        // Validate lot quantities sum to item quantity
        const totalLotQuantity = lotItems.reduce((sum, li) => sum + li.quantity, 0);
        if (totalLotQuantity !== quantity) {
          throw new BadRequestException(
            `Lot quantities (${totalLotQuantity}) must sum to item quantity (${quantity})`,
          );
        }

        // Validate and update lots
        for (const lotItem of lotItems) {
          const lot = await tx.inventoryLot.findUnique({
            where: { id: lotItem.lotId },
            select: {
              id: true,
              productId: true,
              locationId: true,
              availableQuantity: true,
              expiryDate: true,
            },
          });

          if (!lot) {
            throw new NotFoundException(`Lot with ID "${lotItem.lotId}" not found`);
          }

          if (lot.productId !== productId) {
            throw new BadRequestException(`Lot does not belong to product ${productId}`);
          }

          if (lot.locationId !== locationId) {
            throw new BadRequestException(`Lot is not in location ${locationId}`);
          }

          if (lot.availableQuantity < lotItem.quantity) {
            throw new BadRequestException(
              `Insufficient quantity in lot. Available: ${lot.availableQuantity}, Required: ${lotItem.quantity}`,
            );
          }

          // Check if lot is expired
          if (lot.expiryDate && lot.expiryDate <= new Date()) {
            throw new BadRequestException(
              `Cannot use expired lot. Expiry date: ${lot.expiryDate.toISOString().split('T')[0]}`,
            );
          }

          // Update lot quantities
          await tx.inventoryLot.update({
            where: { id: lot.id },
            data: {
              quantity: { decrement: lotItem.quantity },
              availableQuantity: { decrement: lotItem.quantity },
            },
          });
        }
      } else if (options.lotSelection && options.lotSelection !== 'MANUAL') {
        // Auto-select lots based on lot selection strategy
        // Map lot selection to costing method
        const costingMethodMap: Record<string, 'FEFO' | 'FIFO' | 'LIFO'> = {
          FEFO: 'FEFO',
          FIFO: 'FIFO',
          LIFO: 'LIFO',
        };

        const costingMethod = costingMethodMap[options.lotSelection] || 'FEFO';
        const costingResult = await this.costingService.calculateCOGS(
          productId,
          locationId,
          quantity,
          costingMethod,
        );

        lotItems = costingResult.lotBreakdown.map((lot) => ({
          lotId: lot.lotId,
          quantity: lot.quantity,
        }));

        // Update lot quantities
        for (const lotItem of lotItems) {
          await tx.inventoryLot.update({
            where: { id: lotItem.lotId },
            data: {
              quantity: { decrement: lotItem.quantity },
              availableQuantity: { decrement: lotItem.quantity },
            },
          });
        }
      }

      // Update InventoryLocation
      const updated = await tx.inventoryLocation.updateMany({
        where: {
          productId,
          locationId,
        },
        data: {
          quantity: { decrement: quantity },
          availableQuantity: { decrement: quantity },
        },
      });

      if (updated.count === 0) {
        throw new NotFoundException(
          `Inventory location not found for product ${productId} at location ${locationId}`,
        );
      }

      // Get updated values
      const inventoryLocation = await tx.inventoryLocation.findUnique({
        where: {
          productId_locationId: {
            productId,
            locationId,
          },
        },
        select: {
          quantity: true,
          availableQuantity: true,
          reservedQuantity: true,
        },
      });

      if (!inventoryLocation) {
        throw new NotFoundException('Inventory location not found after update');
      }

      // Create inventory transaction
      await tx.inventoryTransaction.create({
        data: {
          productId,
          locationId,
          type: TransactionType.OUTBOUND,
          quantity,
          reason: options.reason,
          referenceId: options.referenceId,
          performedById: options.userId,
        },
      });

      return {
        success: true,
        newQuantity: inventoryLocation.quantity,
        newAvailableQuantity: inventoryLocation.availableQuantity,
        newReservedQuantity: inventoryLocation.reservedQuantity,
        quantityChange: -quantity,
      };
    });

    return result;
  }

  /**
   * Reserve stock (for sales orders)
   */
  async reserveStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: ReserveStockOptions,
  ): Promise<void> {
    // Validate stock availability
    const availability = await this.validationService.validateStockAvailability(
      productId,
      locationId,
      quantity,
    );
    if (!availability.isAvailable) {
      throw new BadRequestException(availability.error);
    }

    // Update reserved and available quantities
    await this.prisma.inventoryLocation.updateMany({
      where: {
        productId,
        locationId,
      },
      data: {
        reservedQuantity: { increment: quantity },
        availableQuantity: { decrement: quantity },
      },
    });
  }

  /**
   * Release reservation (cancel order)
   */
  async releaseReservation(
    productId: string,
    locationId: string,
    quantity: number,
    options: ReserveStockOptions,
  ): Promise<void> {
    // Update reserved and available quantities
    await this.prisma.inventoryLocation.updateMany({
      where: {
        productId,
        locationId,
      },
      data: {
        reservedQuantity: { decrement: quantity },
        availableQuantity: { increment: quantity },
      },
    });
  }

  /**
   * Adjust stock to a specific quantity
   */
  async adjustStock(
    productId: string,
    locationId: string,
    targetQuantity: number,
    options: AdjustStockOptions,
  ): Promise<StockOperationResult> {
    // Validate location and product
    const locationValidation = await this.validationService.validateLocation(locationId);
    if (!locationValidation.isValid) {
      throw new BadRequestException(locationValidation.error);
    }

    const productValidation = await this.validationService.validateProduct(productId);
    if (!productValidation.isValid) {
      throw new NotFoundException(productValidation.error);
    }

    // Get current stock
    const currentStock = await this.prisma.inventoryLocation.findUnique({
      where: {
        productId_locationId: {
          productId,
          locationId,
        },
      },
      select: {
        quantity: true,
        availableQuantity: true,
        reservedQuantity: true,
      },
    });

    const currentQuantity = currentStock?.quantity || 0;
    const quantityChange = targetQuantity - currentQuantity;

    if (quantityChange === 0) {
      // No change needed
      return {
        success: true,
        newQuantity: currentQuantity,
        newAvailableQuantity: currentStock?.availableQuantity || 0,
        newReservedQuantity: currentStock?.reservedQuantity || 0,
        quantityChange: 0,
      };
    }

    // Validate adjustment
    const adjustmentValidation = await this.validationService.validateAdjustment(
      locationId,
      productId,
      currentQuantity,
      targetQuantity,
      options.userId,
      false, // TODO: Add approval support
    );
    if (!adjustmentValidation.canProceed) {
      throw new BadRequestException(adjustmentValidation.error);
    }

    // Execute adjustment
    if (quantityChange > 0) {
      // Increase stock
      return this.increaseStock(productId, locationId, quantityChange, {
        userId: options.userId,
        reason: options.reason,
        referenceId: options.referenceId,
      });
    } else {
      // Decrease stock
      return this.decreaseStock(productId, locationId, Math.abs(quantityChange), {
        userId: options.userId,
        reason: options.reason,
        referenceId: options.referenceId,
      });
    }
  }
}

