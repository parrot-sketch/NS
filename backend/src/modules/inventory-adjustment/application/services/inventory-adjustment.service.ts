import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateInventoryAdjustmentDto } from '../../presentation/dtos/inventory-adjustment/create-inventory-adjustment.dto';
import { UpdateInventoryAdjustmentDto } from '../../presentation/dtos/inventory-adjustment/update-inventory-adjustment.dto';
import { InventoryAdjustmentQueryDto } from '../../presentation/dtos/inventory-adjustment/inventory-adjustment-query.dto';
import {
  InventoryAdjustmentResponseDto,
  InventoryAdjustmentListResponseDto,
  InventoryAdjustmentItemResponseDto,
} from '../../presentation/dtos/inventory-adjustment/inventory-adjustment-response.dto';
import { LocationConfigurationRulesService } from '../../../location-configuration/application/services/location-configuration-rules.service';
import { StockService } from '../../../inventory/application/services/stock.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import { NotificationService } from '../../../notification/application/services/notification.service';
import { NotificationEventType } from '../../../notification/domain/notification-types';
import { Prisma, TransactionType } from '@prisma/client';

@Injectable()
export class InventoryAdjustmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configRules: LocationConfigurationRulesService,
    private readonly stockService: StockService,
    private readonly auditService: AuditService,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Generate unique adjustment number
   */
  private async generateAdjustmentNumber(): Promise<string> {
    const prefix = 'ADJ';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of adjustments this month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const count = await this.prisma.inventoryAdjustment.count({
      where: {
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `${prefix}-${year}${month}-${sequence}`;
  }

  /**
   * Create a new inventory adjustment (location-aware)
   */
  async create(
    dto: CreateInventoryAdjustmentDto,
    userId?: string,
  ): Promise<InventoryAdjustmentResponseDto> {
    // Validate items
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Adjustment must have at least one item');
    }

    // Validate products exist and are active
    const productIds = dto.items.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        status: 'ACTIVE', // Only allow adjustments for active products
      },
      select: { id: true, name: true, sku: true, status: true },
    });

    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missingIds = productIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Products not found or inactive: ${missingIds.join(', ')}`);
    }

    // Validate locations exist and are active
    const locationIds = [...new Set(dto.items.map((item) => item.locationId))];
    const locations = await this.prisma.location.findMany({
      where: { id: { in: locationIds } },
      select: { id: true, name: true, isActive: true },
    });

    if (locations.length !== locationIds.length) {
      const foundIds = locations.map((l) => l.id);
      const missingIds = locationIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Locations not found: ${missingIds.join(', ')}`);
    }

    // Check for inactive locations
    const inactiveLocations = locations.filter((l) => !l.isActive);
    if (inactiveLocations.length > 0) {
      throw new BadRequestException(
        `Cannot adjust inventory in inactive locations: ${inactiveLocations.map((l) => l.name).join(', ')}`,
      );
    }

    // Get current stock from InventoryLocation for each product-location combination
    const inventoryLocations = await this.prisma.inventoryLocation.findMany({
      where: {
        OR: dto.items.map((item) => ({
          productId: item.productId,
          locationId: item.locationId,
        })),
      },
      select: {
        productId: true,
        locationId: true,
        quantity: true,
      },
    });

    // Validate quantities match current stock and apply configuration rules
    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) continue;

      // Find current stock in this location
      const inventoryLocation = inventoryLocations.find(
        (il) => il.productId === item.productId && il.locationId === item.locationId,
      );
      const currentStock = inventoryLocation?.quantity || 0;

      if (item.quantityBefore !== currentStock) {
        throw new BadRequestException(
          `Product ${product.name} (${product.sku}) current stock in location is ${currentStock}, but adjustment specifies ${item.quantityBefore}. Please refresh and try again.`,
        );
      }

      // Validate adjustment against location configuration
      const adjustmentValidation = await this.configRules.validateAdjustment(
        item.locationId,
        item.productId,
        item.quantityBefore,
        item.quantityAfter,
        userId,
        dto.hasApproval || false,
      );

      if (!adjustmentValidation.canProceed) {
        if (adjustmentValidation.requiresApproval) {
          throw new UnauthorizedException(
            adjustmentValidation.error || 'Approval required for this adjustment',
          );
        } else {
          throw new BadRequestException(
            adjustmentValidation.error || 'Adjustment validation failed',
          );
        }
      }

      // Validate stock operation (negative stock prevention)
      const quantityChange = item.quantityAfter - item.quantityBefore;
      const stockValidation = await this.configRules.validateStockOperation(
        item.locationId,
        item.productId,
        quantityChange,
        'adjustment',
      );

      if (!stockValidation.isValid) {
        throw new BadRequestException(stockValidation.error);
      }
    }

    // Generate adjustment number
    const adjustmentNumber = await this.generateAdjustmentNumber();

    // Create adjustment with items and update stock in a transaction
    const adjustment = await this.prisma.$transaction(async (tx) => {
      // Create adjustment
      const newAdjustment = await tx.inventoryAdjustment.create({
        data: {
          adjustmentNumber,
          adjustmentDate: dto.adjustmentDate ? new Date(dto.adjustmentDate) : new Date(),
          reason: dto.reason,
          notes: dto.notes,
          createdById: userId || '',
          items: {
            create: dto.items.map((item) => ({
              productId: item.productId,
              locationId: item.locationId,
              quantityBefore: item.quantityBefore,
              quantityAfter: item.quantityAfter,
              quantityChange: item.quantityAfter - item.quantityBefore,
              reason: item.reason,
            })),
          },
        },
        include: {
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                },
              },
              location: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      return newAdjustment;
    });

    // Update stock using StockService (after adjustment record is created)
    // StockService handles all stock operations, transactions, and validation
    for (const item of dto.items) {
      if (item.quantityAfter !== item.quantityBefore) {
        await this.stockService.adjustStock(
          item.productId,
          item.locationId,
          item.quantityAfter,
          {
            userId: userId || '',
            reason: item.reason || dto.reason || 'Inventory adjustment',
            referenceId: adjustment.id,
            quantityBefore: item.quantityBefore,
          },
        );
      }
    }

    const response = this.mapToResponseDto(adjustment);

    // Audit log
    await this.auditService.log({
      userId,
      action: 'CREATE',
      resource: 'InventoryAdjustment',
      resourceId: response.id,
      status: 'SUCCESS',
      changes: {
        adjustmentNumber: response.adjustmentNumber,
        adjustmentDate: response.adjustmentDate,
        reason: response.reason,
        items: response.items.map((i) => ({
          productId: i.productId,
          locationId: i.locationId,
          quantityBefore: i.quantityBefore,
          quantityAfter: i.quantityAfter,
        })),
      },
    });

    // Notification (best-effort – do not fail adjustment if notifications fail)
    if (userId) {
      try {
        await this.notificationService.createNotification({
          userId,
          type: NotificationEventType.INVENTORY_ADJUSTMENT_CREATED,
          title: `Inventory adjustment ${response.adjustmentNumber} created`,
          body: `An inventory adjustment affecting ${response.items.length} item(s) was created.`,
          resource: 'InventoryAdjustment',
          resourceId: response.id,
          locationId: response.items[0]?.locationId || null,
          metadata: {
            adjustmentNumber: response.adjustmentNumber,
            itemCount: response.items.length,
          },
        });
      } catch (error) {
        console.error('Failed to create inventory adjustment notification:', error);
      }
    }

    return response;
  }

  /**
   * Find all adjustments with pagination and filtering
   */
  async findAll(query: InventoryAdjustmentQueryDto): Promise<InventoryAdjustmentListResponseDto> {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.InventoryAdjustmentWhereInput = {};

    if (query.productId) {
      where.items = {
        some: {
          productId: query.productId,
        },
      };
    }

    if (query.dateFrom || query.dateTo) {
      where.adjustmentDate = {};
      if (query.dateFrom) {
        where.adjustmentDate.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        where.adjustmentDate.lte = new Date(query.dateTo);
      }
    }

    if (query.search) {
      where.OR = [
        { adjustmentNumber: { contains: query.search, mode: 'insensitive' } },
        { reason: { contains: query.search, mode: 'insensitive' } },
        { items: { some: { product: { name: { contains: query.search, mode: 'insensitive' } } } } },
        { items: { some: { product: { sku: { contains: query.search, mode: 'insensitive' } } } } },
      ];
    }

    const [adjustments, total] = await Promise.all([
      this.prisma.inventoryAdjustment.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [query.sortBy || 'adjustmentDate']: query.sortOrder || 'desc',
        },
        include: {
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                },
              },
              location: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.inventoryAdjustment.count({ where }),
    ]);

    return {
      items: adjustments.map((adj) => this.mapToResponseDto(adj)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Find one adjustment by ID
   */
  async findOne(id: string): Promise<InventoryAdjustmentResponseDto> {
    const adjustment = await this.prisma.inventoryAdjustment.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
          },
        },
      },
    });

    if (!adjustment) {
      throw new NotFoundException(`Inventory adjustment with ID "${id}" not found`);
    }

    return this.mapToResponseDto(adjustment);
  }

  /**
   * Update adjustment (limited - mainly notes/reason)
   */
  async update(
    id: string,
    dto: UpdateInventoryAdjustmentDto,
    userId?: string,
  ): Promise<InventoryAdjustmentResponseDto> {
    const adjustment = await this.prisma.inventoryAdjustment.findUnique({
      where: { id },
    });

    if (!adjustment) {
      throw new NotFoundException(`Inventory adjustment with ID "${id}" not found`);
    }

    // Only allow updating notes and reason, not items (items affect stock)
    const updated = await this.prisma.inventoryAdjustment.update({
      where: { id },
      data: {
        reason: dto.reason,
        notes: dto.notes,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
          },
        },
      },
    });

    const response = this.mapToResponseDto(updated);

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      resource: 'InventoryAdjustment',
      resourceId: response.id,
      status: 'SUCCESS',
      changes: {
        reasonBefore: adjustment.reason,
        notesBefore: adjustment.notes,
        reasonAfter: response.reason,
        notesAfter: response.notes,
      },
    });

    return response;
  }

  /**
   * Delete adjustment (with stock reversal)
   */
  async remove(id: string, userId?: string): Promise<void> {
    const adjustment = await this.prisma.inventoryAdjustment.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!adjustment) {
      throw new NotFoundException(`Inventory adjustment with ID "${id}" not found`);
    }

    // Reverse stock changes in a transaction (location-aware)
    // Get locationId from inventory transactions created during adjustment
    const transactions = await this.prisma.inventoryTransaction.findMany({
      where: {
        referenceId: adjustment.id,
      },
      select: {
        productId: true,
        locationId: true,
        quantity: true,
        type: true,
      },
    });

    await this.prisma.$transaction(async (tx) => {
      // Reverse InventoryLocation quantities
      for (const txRecord of transactions) {
        if (txRecord.locationId) {
          // Get the adjustment item to know the original quantityBefore
          const adjustmentItem = adjustment.items.find(
            (item) => item.productId === txRecord.productId,
          );

          if (adjustmentItem) {
            // Get current reserved quantity
            const currentInventoryLocation = await tx.inventoryLocation.findUnique({
              where: {
                productId_locationId: {
                  productId: txRecord.productId,
                  locationId: txRecord.locationId,
                },
              },
              select: { reservedQuantity: true },
            });
            const reservedQty = currentInventoryLocation?.reservedQuantity || 0;

            // Restore to quantityBefore
            await tx.inventoryLocation.updateMany({
              where: {
                productId: txRecord.productId,
                locationId: txRecord.locationId,
              },
              data: {
                quantity: adjustmentItem.quantityBefore,
                availableQuantity: adjustmentItem.quantityBefore - reservedQty,
              },
            });
          }
        }
      }

      // Delete adjustment (cascade will delete items)
      await tx.inventoryAdjustment.delete({
        where: { id },
      });
    });

    await this.auditService.log({
      userId,
      action: 'DELETE',
      resource: 'InventoryAdjustment',
      resourceId: id,
      status: 'SUCCESS',
      changes: {
        adjustmentNumber: adjustment.adjustmentNumber,
        adjustmentDate: adjustment.adjustmentDate,
        items: adjustment.items.map((i) => ({
          productId: i.productId,
          quantityBefore: i.quantityBefore,
          quantityAfter: i.quantityAfter,
        })),
      },
    });
  }

  /**
   * Map Prisma adjustment to response DTO
   */
  private mapToResponseDto(adjustment: any): InventoryAdjustmentResponseDto {
    return {
      id: adjustment.id,
      adjustmentNumber: adjustment.adjustmentNumber,
      adjustmentDate: adjustment.adjustmentDate,
      reason: adjustment.reason,
      notes: adjustment.notes,
      createdById: adjustment.createdById,
      createdByName: `${adjustment.createdBy.firstName} ${adjustment.createdBy.lastName}`,
      createdAt: adjustment.createdAt,
      updatedAt: adjustment.updatedAt,
      items: adjustment.items.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        productSku: item.product.sku,
        locationId: item.locationId,
        locationName: item.location?.name || 'Unknown',
        quantityBefore: item.quantityBefore,
        quantityAfter: item.quantityAfter,
        quantityChange: item.quantityChange,
        reason: item.reason,
        createdAt: item.createdAt,
      })),
    };
  }
}
