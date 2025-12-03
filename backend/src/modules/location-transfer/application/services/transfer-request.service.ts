import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateLocationTransferDto } from '../../presentation/dtos/location-transfer/create-location-transfer.dto';
import { LocationTransferResponseDto } from '../../presentation/dtos/location-transfer/location-transfer-response.dto';
import { TransferValidationService } from './transfer-validation.service';
import { TransferNumberGenerator } from '../utils/transfer-number-generator';
import { TransferStatus, UserRole } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { TransferMapper } from '../utils/transfer-mapper.util';

/**
 * Service for handling transfer request creation
 */
@Injectable()
export class TransferRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: TransferValidationService,
    private readonly numberGenerator: TransferNumberGenerator,
  ) {}

  /**
   * Create a new transfer request
   */
  async create(
    dto: CreateLocationTransferDto,
    userId: string,
    userRole?: string,
  ): Promise<LocationTransferResponseDto> {
    // Validate locations
    await this.validationService.validateLocations(
      dto.sourceLocationId,
      dto.destinationLocationId,
    );

    // Validate stock availability
    await this.validationService.validateStockAvailability(dto.sourceLocationId, dto.items);

    // Generate transfer number
    const transferNumber = await this.numberGenerator.generate();

    // Determine if approval is required
    // Auto-require approval if user is NOT an admin
    // Otherwise, check destination location configuration or manual override
    // Handle role comparison - JWT role comes as string, enum is also string
    const roleString = userRole ? String(userRole) : '';
    const isAdmin = roleString === 'ADMIN' || roleString === UserRole.ADMIN;
    
    let requiresApproval: boolean;
    if (isAdmin) {
      // Admin can override, but defaults to location config or false
      try {
        const destinationConfig = await this.prisma.locationConfiguration.findUnique({
          where: { locationId: dto.destinationLocationId },
          select: { requireApprovalForAdjustments: true },
        });
        requiresApproval = dto.requiresApproval ?? destinationConfig?.requireApprovalForAdjustments ?? false;
      } catch (error) {
        // If location config lookup fails, default to manual override or false
        requiresApproval = dto.requiresApproval ?? false;
      }
    } else {
      // Non-admin users always require approval (ignore manual override for security)
      // If userRole is undefined, default to requiring approval for safety
      requiresApproval = true;
    }

    // Create transfer with items in a transaction
    const transfer = await this.prisma.$transaction(async (tx) => {
      // Create transfer
      const newTransfer = await tx.locationTransfer.create({
        data: {
          transferNumber,
          sourceLocationId: dto.sourceLocationId,
          destinationLocationId: dto.destinationLocationId,
          status: TransferStatus.PENDING,
          requestedById: userId,
          requestReason: dto.requestReason,
          requestNotes: dto.requestNotes,
          requiresApproval,
          trackingNumber: dto.trackingNumber,
          carrier: dto.carrier,
          estimatedArrival: dto.estimatedArrival ? new Date(dto.estimatedArrival) : null,
          internalNotes: dto.internalNotes,
        },
      });

      // Create transfer items
      const items = await Promise.all(
        dto.items.map(async (item) => {
          const transferItem = await tx.locationTransferItem.create({
            data: {
              transferId: newTransfer.id,
              productId: item.productId,
              quantity: item.quantity,
              notes: item.notes,
            },
          });

          // Create lot items if provided
          if (item.lots && item.lots.length > 0) {
            await Promise.all(
              item.lots.map((lotItem) =>
                tx.locationTransferItemLot.create({
                  data: {
                    transferItemId: transferItem.id,
                    lotId: lotItem.lotId,
                    quantity: lotItem.quantity,
                  },
                }),
              ),
            );
          }

          return transferItem;
        }),
      );

      return { ...newTransfer, items };
    });

    // Fetch full transfer with relations for response
    return this.getById(transfer.id);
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
      throw new Error('Transfer not found'); // This shouldn't happen, but TypeScript needs it
    }

    return TransferMapper.mapToResponseDto(transfer);
  }
}

