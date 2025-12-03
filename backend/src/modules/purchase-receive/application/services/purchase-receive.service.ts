import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreatePurchaseReceiveDto } from '../../presentation/dtos/purchase-receive/create-purchase-receive.dto';
import { UpdatePurchaseReceiveDto } from '../../presentation/dtos/purchase-receive/update-purchase-receive.dto';
import { PurchaseReceiveQueryDto } from '../../presentation/dtos/purchase-receive/purchase-receive-query.dto';
import {
  PurchaseReceiveResponseDto,
  PurchaseReceiveListResponseDto,
  PurchaseReceiveItemResponseDto,
} from '../../presentation/dtos/purchase-receive/purchase-receive-response.dto';
import { LocationConfigurationRulesService } from '../../../location-configuration/application/services/location-configuration-rules.service';
import { StockService } from '../../../inventory/application/services/stock.service';
import { Prisma, ReceiveStatus, OrderStatus, TransactionType } from '@prisma/client';

@Injectable()
export class PurchaseReceiveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configRules: LocationConfigurationRulesService,
    private readonly stockService: StockService,
  ) {}

  /**
   * Generate unique receive number
   */
  private async generateReceiveNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const prefix = 'PR';

    // Get the last receive number for this month
    const lastReceive = await this.prisma.purchaseReceive.findFirst({
      where: {
        receiveNumber: {
          startsWith: `${prefix}-${year}${month}`,
        },
      },
      orderBy: {
        receiveNumber: 'desc',
      },
    });

    let sequence = 1;
    if (lastReceive) {
      const lastSequence = parseInt(lastReceive.receiveNumber.split('-')[2] || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}-${year}${month}-${String(sequence).padStart(4, '0')}`;
  }

  /**
   * Calculate total received quantity for an order item
   */
  private async getTotalReceivedQuantity(orderItemId: string): Promise<number> {
    const receives = await this.prisma.purchaseReceiveItem.findMany({
      where: {
        orderItemId,
        receive: {
          status: {
            not: 'CANCELLED',
          },
        },
      },
    });

    return receives.reduce((sum, item) => sum + item.quantityReceived, 0);
  }

  /**
   * Check if order is fully received
   */
  private async isOrderFullyReceived(orderId: string): Promise<boolean> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
      },
    });

    if (!order) {
      return false;
    }

    for (const orderItem of order.items) {
      const totalReceived = await this.getTotalReceivedQuantity(orderItem.id);
      if (totalReceived < orderItem.quantity) {
        return false;
      }
    }

    return true;
  }

  /**
   * Calculate total inventoriable cost from cost components
   */
  private calculateInventoriableCost(
    unitPrice: number,
    quantity: number,
    shippingCost?: number,
    handlingCost?: number,
    importDuty?: number,
    otherCosts?: number,
  ): { totalCost: number; unitCost: number } {
    // Base purchase cost
    const purchaseCost = unitPrice * quantity;
    
    // Add all inventoriable cost components
    const totalInventoriableCost =
      purchaseCost +
      (shippingCost || 0) +
      (handlingCost || 0) +
      (importDuty || 0) +
      (otherCosts || 0);
    
    // Calculate cost per unit
    const unitInventoriableCost = quantity > 0 ? totalInventoriableCost / quantity : 0;
    
    return {
      totalCost: totalInventoriableCost,
      unitCost: unitInventoriableCost,
    };
  }

  /**
   * Update inventory for received items (location-aware with configuration rules and lot tracking)
   * Now uses StockService for centralized stock operations
   */
  private async updateInventory(
    items: Array<{
      productId: string;
      quantity: number;
      locationId: string;
      unitCost: number; // Cost per unit (inventoriable cost)
      lots?: Array<{
        lotNumber: string;
        expiryDate?: string;
        quantity: number;
        manufacturerLotNumber?: string;
        serialNumbers?: string[];
      }>;
    }>,
    userId: string,
    receiveId: string,
    supplierName?: string,
  ): Promise<void> {
    // Use StockService to handle all stock operations
    for (const item of items) {
      await this.stockService.increaseStock(
        item.productId,
        item.locationId,
        item.quantity,
        {
          userId,
          reason: 'Purchase Receive',
          referenceId: receiveId,
          unitCost: item.unitCost,
          lots: item.lots?.map((lot) => ({
            lotNumber: lot.lotNumber,
            quantity: lot.quantity,
            expiryDate: lot.expiryDate,
            manufacturerLotNumber: lot.manufacturerLotNumber,
            serialNumbers: lot.serialNumbers,
          })),
          supplierName,
          receiveId,
        },
      );
    }
  }

  /**
   * Create a new purchase receive
   * Supports two modes:
   * 1. PO-based receive: orderId provided, items reference orderItemId
   * 2. Direct receive: orderId omitted, items reference productId directly
   */
  async create(dto: CreatePurchaseReceiveDto, userId: string): Promise<PurchaseReceiveResponseDto> {
    // Validate location exists and is active
    const location = await this.prisma.location.findUnique({
      where: { id: dto.locationId },
    });
    if (!location) {
      throw new NotFoundException(`Location with ID "${dto.locationId}" not found`);
    }
    if (!location.isActive) {
      throw new BadRequestException(`Location "${location.name}" is not active`);
    }

    // Validate items
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Receive must have at least one item');
    }

    // Determine mode: PO-based or direct receive
    const isPOBased = !!dto.orderId;
    let order = null;

    // Mode 1: PO-based receive - validate order exists
    if (isPOBased) {
      order = await this.prisma.order.findUnique({
        where: { id: dto.orderId },
        include: {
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

      if (!order) {
        throw new NotFoundException(`Order with ID "${dto.orderId}" not found`);
      }

      // Validate order status (can't receive cancelled orders)
      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException('Cannot receive a cancelled order');
      }
    }

    // Validate all products exist (for both modes)
    const productIds: string[] = [];
    if (isPOBased) {
      // Extract product IDs from order items that will be received
      for (const item of dto.items) {
        if (!item.orderItemId) {
          throw new BadRequestException('orderItemId is required when orderId is provided');
        }
        const orderItem = order.items.find((oi) => oi.id === item.orderItemId);
        if (!orderItem) {
          throw new NotFoundException(
            `Order item with ID "${item.orderItemId}" not found in order`,
          );
        }
        productIds.push(orderItem.productId);
      }
    } else {
      // Extract product IDs directly from items
      for (const item of dto.items) {
        if (!item.productId) {
          throw new BadRequestException('productId is required when orderId is not provided');
        }
        productIds.push(item.productId);
      }
    }

    // Validate all products exist and are active
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        status: 'ACTIVE', // Only allow receiving active products
      },
      select: {
        id: true,
        name: true,
        sku: true,
        unitPrice: true,
        status: true,
      },
    });

    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missingIds = productIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Products not found or inactive: ${missingIds.join(', ')}`);
    }

    // Additional validation: Check for duplicate products in items (for direct receives)
    if (!isPOBased) {
      const uniqueProductIds = new Set(productIds);
      if (uniqueProductIds.size !== productIds.length) {
        throw new BadRequestException(
          'Duplicate products found in receive items. Each product can only appear once per receive.',
        );
      }
    }

    // Validate order items and calculate received quantities
    const receiveItems = [];
    const inventoryUpdateItems: Array<{
      productId: string;
      quantity: number;
      locationId: string;
      unitCost: number; // Cost per unit (inventoriable cost)
      lots?: Array<{
        lotNumber: string;
        expiryDate?: string;
        quantity: number;
        manufacturerLotNumber?: string;
        serialNumbers?: string[];
      }>;
    }> = [];

    const productCostUpdates = new Map<string, number>();

    for (const item of dto.items) {
      let productId: string;
      let productName: string;
      let productSku: string;
      let unitCost: number;
      let quantityOrdered: number | null = null;

      if (isPOBased) {
        // Mode 1: PO-based receive
        const orderItem = order.items.find((oi) => oi.id === item.orderItemId);
        if (!orderItem) {
          throw new NotFoundException(
            `Order item with ID "${item.orderItemId}" not found in order`,
          );
        }

        // Check total received quantity (including this receive)
        const totalReceived = await this.getTotalReceivedQuantity(item.orderItemId);
        const newTotalReceived = totalReceived + item.quantityReceived;

        if (newTotalReceived > orderItem.quantity) {
          throw new BadRequestException(
            `Cannot receive more than ordered quantity for product ${orderItem.product.name}. Ordered: ${orderItem.quantity}, Already received: ${totalReceived}, Trying to receive: ${item.quantityReceived}`,
          );
        }

        productId = orderItem.productId;
        productName = orderItem.product.name;
        productSku = orderItem.product.sku;
        unitCost = item.unitCost ?? item.unitPrice ?? Number(orderItem.unitPrice); // Convert Decimal to number
        quantityOrdered = orderItem.quantity;
      } else {
        // Mode 2: Direct receive
        const product = products.find((p) => p.id === item.productId);
        if (!product) {
          throw new NotFoundException(`Product with ID "${item.productId}" not found`);
        }

        productId = product.id;
        productName = product.name;
        productSku = product.sku;
        unitCost = item.unitCost ?? item.unitPrice ?? Number(product.unitPrice); // Convert Decimal to number
        quantityOrdered = null; // No order, so no ordered quantity
      }

      if (!unitCost || unitCost <= 0) {
        throw new BadRequestException(
          `Unit cost must be greater than 0 for product ${productName} (${productSku})`,
        );
      }

      // Use item-specific locationId if provided, otherwise use receive locationId
      const itemLocationId = item.locationId || dto.locationId;

      // Validate item location if different from receive location
      if (item.locationId && item.locationId !== dto.locationId) {
        const itemLocation = await this.prisma.location.findUnique({
          where: { id: item.locationId },
        });
        if (!itemLocation || !itemLocation.isActive) {
          throw new BadRequestException(`Item location "${itemLocationId}" is not valid or active`);
        }
      }

      // Validate product can be stored in location (temperature, etc.)
      const productValidation = await this.configRules.validateProductForLocation(
        productId,
        itemLocationId,
      );
      if (!productValidation.isValid) {
        throw new BadRequestException(
          `Product ${productName} (${productSku}) cannot be stored in location: ${productValidation.error}`,
        );
      }

      // Calculate inventoriable costs
      const costCalculation = this.calculateInventoriableCost(
        unitCost,
        item.quantityReceived,
        item.shippingCost,
        item.handlingCost,
        item.importDuty,
        item.otherCosts,
      );

      receiveItems.push({
        orderItemId: isPOBased ? item.orderItemId : null,
        productId: productId,
        quantityOrdered: quantityOrdered,
        quantityReceived: item.quantityReceived,
        unitPrice: unitCost,
        shippingCost: item.shippingCost || undefined,
        handlingCost: item.handlingCost || undefined,
        importDuty: item.importDuty || undefined,
        otherCosts: item.otherCosts || undefined,
        totalInventoriableCost: costCalculation.totalCost,
        unitInventoriableCost: costCalculation.unitCost,
      });

      // Prepare lot information for inventory update
      const lotInfo = item.lots?.map((lot) => ({
        lotNumber: lot.lotNumber,
        expiryDate: lot.expiryDate,
        quantity: lot.quantity,
        manufacturerLotNumber: lot.manufacturerLotNumber,
        serialNumbers: lot.serialNumbers,
      }));

      inventoryUpdateItems.push({
        productId: productId,
        quantity: item.quantityReceived,
        locationId: itemLocationId,
        unitCost: costCalculation.unitCost, // Pass unit cost for lot creation
        lots: lotInfo,
      });

      productCostUpdates.set(productId, costCalculation.unitCost);
    }

    // Generate receive number
    const receiveNumber = await this.generateReceiveNumber();

    // Create receive with items
    const receive = await this.prisma.purchaseReceive.create({
      data: {
        receiveNumber,
        orderId: dto.orderId || null, // Can be null for direct receives
        receiveDate: dto.receiveDate ? new Date(dto.receiveDate) : new Date(),
        notes: dto.notes,
        status: ReceiveStatus.COMPLETED, // Auto-complete on creation
        createdById: userId,
        items: {
          create: receiveItems.map((item) => ({
            orderItemId: item.orderItemId || null, // Can be null for direct receives
            productId: item.productId,
            quantityOrdered: item.quantityOrdered,
            quantityReceived: item.quantityReceived,
            unitPrice: item.unitPrice,
            // Inventoriable cost components
            shippingCost: item.shippingCost || null,
            handlingCost: item.handlingCost || null,
            importDuty: item.importDuty || null,
            otherCosts: item.otherCosts || null,
            totalInventoriableCost: item.totalInventoriableCost,
            unitInventoriableCost: item.unitInventoriableCost,
          })),
        },
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            totalAmount: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        items: {
          include: {
            orderItem: {
              select: {
                id: true,
                quantity: true,
                unitPrice: true,
                totalPrice: true,
              },
            },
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

    // Get supplier name from order if available
    let supplierName: string | undefined;
    if (isPOBased && order) {
      const supplier = await this.prisma.supplier.findUnique({
        where: { id: order.supplierId },
        select: { name: true },
      });
      supplierName = supplier?.name;
    }

    // Update inventory (location-aware with lot tracking)
    await this.updateInventory(inventoryUpdateItems, userId, receive.id, supplierName);

    // Update order status based on receive progress (only if PO-based receive)
    if (isPOBased && order) {
      const isFullyReceived = await this.isOrderFullyReceived(dto.orderId!);

      if (isFullyReceived) {
        // Order is fully received - update to RECEIVED
        if (order.status !== OrderStatus.RECEIVED) {
          await this.prisma.order.update({
            where: { id: dto.orderId! },
            data: { status: OrderStatus.RECEIVED },
          });
        }
      } else {
        // Order is partially received - update status if it's still PENDING or APPROVED
        // This indicates goods are being received (in transit or ordered)
        if (order.status === OrderStatus.PENDING || order.status === OrderStatus.APPROVED) {
          await this.prisma.order.update({
            where: { id: dto.orderId! },
            data: { status: OrderStatus.ORDERED },
          });
        }
      }
    }

    if (productCostUpdates.size > 0) {
      await Promise.all(
        Array.from(productCostUpdates.entries()).map(([productId, cost]) =>
          this.prisma.product.update({
            where: { id: productId },
            data: { unitPrice: new Prisma.Decimal(cost) },
          }),
        ),
      );
    }

    return this.mapToResponseDto(receive);
  }

  /**
   * Get all purchase receives with pagination and filtering
   */
  async findAll(query: PurchaseReceiveQueryDto): Promise<PurchaseReceiveListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PurchaseReceiveWhereInput = {};

    if (query.search) {
      where.OR = [
        { receiveNumber: { contains: query.search, mode: 'insensitive' } },
        {
          order: {
            orderNumber: { contains: query.search, mode: 'insensitive' },
          },
        },
        {
          items: {
            some: {
              product: {
                OR: [
                  { name: { contains: query.search, mode: 'insensitive' } },
                  { sku: { contains: query.search, mode: 'insensitive' } },
                ],
              },
            },
          },
        },
      ];
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.orderId) {
      where.orderId = query.orderId;
    }

    if (query.receiveDateFrom || query.receiveDateTo) {
      where.receiveDate = {};
      if (query.receiveDateFrom) {
        where.receiveDate.gte = new Date(query.receiveDateFrom);
      }
      if (query.receiveDateTo) {
        where.receiveDate.lte = new Date(query.receiveDateTo);
      }
    }

    const [receives, total] = await Promise.all([
      this.prisma.purchaseReceive.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [query.sortBy || 'receiveDate']: query.sortOrder || 'desc',
        },
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              status: true,
              totalAmount: true,
            },
          },
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          items: {
            include: {
              orderItem: {
                select: {
                  id: true,
                  quantity: true,
                  unitPrice: true,
                  totalPrice: true,
                },
              },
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
      }),
      this.prisma.purchaseReceive.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: receives.map((receive) => this.mapToResponseDto(receive)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get a single purchase receive by ID
   */
  async findOne(id: string): Promise<PurchaseReceiveResponseDto> {
    const receive = await this.prisma.purchaseReceive.findUnique({
      where: { id },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            totalAmount: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        items: {
          include: {
            orderItem: {
              select: {
                id: true,
                quantity: true,
                unitPrice: true,
                totalPrice: true,
              },
            },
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

    if (!receive) {
      throw new NotFoundException(`Purchase receive with ID "${id}" not found`);
    }

    return this.mapToResponseDto(receive);
  }

  /**
   * Update purchase receive
   */
  async update(
    id: string,
    dto: UpdatePurchaseReceiveDto,
    userId?: string,
  ): Promise<PurchaseReceiveResponseDto> {
    const existingReceive = await this.prisma.purchaseReceive.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!existingReceive) {
      throw new NotFoundException(`Purchase receive with ID "${id}" not found`);
    }

    // Can't update cancelled receives
    if (existingReceive.status === ReceiveStatus.CANCELLED) {
      throw new BadRequestException('Cannot update a cancelled receive');
    }

    const updateData: Prisma.PurchaseReceiveUpdateInput = {};

    if (dto.receiveDate !== undefined) {
      updateData.receiveDate = new Date(dto.receiveDate);
    }

    if (dto.notes !== undefined) {
      updateData.notes = dto.notes;
    }

    if (dto.status !== undefined) {
      updateData.status = dto.status;
    }

    // Note: Updating items after receive is complex (inventory adjustments needed)
    // For now, we'll only allow status and notes updates
    // Items updates should be done through cancellation and re-creation

    const receive = await this.prisma.purchaseReceive.update({
      where: { id },
      data: updateData,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            totalAmount: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        items: {
          include: {
            orderItem: {
              select: {
                id: true,
                quantity: true,
                unitPrice: true,
                totalPrice: true,
              },
            },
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

    return this.mapToResponseDto(receive);
  }

  /**
   * Delete (cancel) purchase receive
   */
  async remove(id: string, userId: string): Promise<void> {
    const receive = await this.prisma.purchaseReceive.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!receive) {
      throw new NotFoundException(`Purchase receive with ID "${id}" not found`);
    }

    // Reverse inventory transactions (location-aware)
    // Note: We need to get locationId from the inventory transactions created during receive
    const transactions = await this.prisma.inventoryTransaction.findMany({
      where: {
        referenceId: receive.id,
        type: TransactionType.INBOUND,
      },
      select: {
        productId: true,
        locationId: true,
        quantity: true,
      },
    });

    // Group by productId and locationId to reverse correctly
    const reversalMap = new Map<string, { locationId: string | null; quantity: number }[]>();
    transactions.forEach((tx) => {
      const key = tx.productId;
      if (!reversalMap.has(key)) {
        reversalMap.set(key, []);
      }
      reversalMap.get(key)!.push({
        locationId: tx.locationId,
        quantity: tx.quantity,
      });
    });

    // Reverse inventory for each product-location combination
    for (const [productId, locations] of reversalMap.entries()) {
      for (const loc of locations) {
        if (loc.locationId) {
          // Decrement InventoryLocation
          await this.prisma.inventoryLocation.updateMany({
            where: {
              productId,
              locationId: loc.locationId,
            },
            data: {
              quantity: {
                decrement: loc.quantity,
              },
              availableQuantity: {
                decrement: loc.quantity,
              },
            },
          });

          // Create reverse inventory transaction
          await this.prisma.inventoryTransaction.create({
            data: {
              productId,
              locationId: loc.locationId,
              type: TransactionType.OUTBOUND,
              quantity: loc.quantity,
              reason: 'Purchase Receive Cancellation',
              referenceId: receive.id,
              performedById: userId,
            },
          });
        }
      }
    }

    // Update order status if needed (only for PO-based receives)
    if (receive.orderId) {
      const order = await this.prisma.order.findUnique({
        where: { id: receive.orderId },
      });

      if (order && order.status === OrderStatus.RECEIVED) {
        // Check if still fully received
        const isFullyReceived = await this.isOrderFullyReceived(receive.orderId);
        if (!isFullyReceived) {
          await this.prisma.order.update({
            where: { id: receive.orderId },
            data: { status: OrderStatus.ORDERED },
          });
        }
      }
    }

    // Delete receive (cascade will delete items)
    await this.prisma.purchaseReceive.delete({
      where: { id },
    });
  }

  /**
   * Map Prisma model to response DTO
   */
  private mapToResponseDto(receive: any): PurchaseReceiveResponseDto {
    return {
      id: receive.id,
      receiveNumber: receive.receiveNumber,
      orderId: receive.orderId,
      order: receive.order || null,
      status: receive.status,
      receiveDate: receive.receiveDate,
      notes: receive.notes,
      createdById: receive.createdById,
      createdBy: receive.createdBy || null,
      createdAt: receive.createdAt,
      updatedAt: receive.updatedAt,
      items: receive.items.map((item: any) => ({
        id: item.id,
        receiveId: item.receiveId,
        orderItemId: item.orderItemId,
        orderItem: item.orderItem || null,
        productId: item.productId,
        product: item.product || null,
        quantityOrdered: item.quantityOrdered,
        quantityReceived: item.quantityReceived,
        unitPrice: Number(item.unitPrice),
        createdAt: item.createdAt,
      })),
    };
  }
}
