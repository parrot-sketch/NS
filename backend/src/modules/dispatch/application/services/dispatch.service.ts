import { BadRequestException, Injectable, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateDispatchDto } from '../../presentation/dtos/dispatch/create-dispatch.dto';
import { UpdateDispatchDto } from '../../presentation/dtos/dispatch/update-dispatch.dto';
import { DispatchQueryDto } from '../../presentation/dtos/dispatch/dispatch-query.dto';
import {
  DispatchResponseDto,
  DispatchListResponseDto,
  DispatchItemResponseDto,
} from '../../presentation/dtos/dispatch/dispatch-response.dto';
import { LocationConfigurationRulesService } from '../../../location-configuration/application/services/location-configuration-rules.service';
import { InventoryCostingService } from '../../../inventory-costing/application/services/inventory-costing.service';
import { StockService } from '../../../inventory/application/services/stock.service';
import { SalesOrderService } from '../../../sales-order/application/services/sales-order.service';
import { Prisma, DispatchStatus, SalesOrderStatus, TransactionType } from '@prisma/client';

@Injectable()
export class DispatchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configRules: LocationConfigurationRulesService,
    private readonly costingService: InventoryCostingService,
    private readonly stockService: StockService,
    @Inject(forwardRef(() => SalesOrderService))
    private readonly salesOrderService: SalesOrderService,
  ) {}

  /**
   * Generate unique dispatch number
   */
  private async generateDispatchNumber(): Promise<string> {
    const prefix = 'DISP';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of dispatches this month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const count = await this.prisma.dispatch.count({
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
   * Create a dispatch from a sales order (helper method)
   * Auto-populates dispatch data from sales order
   */
  async createFromSalesOrder(
    salesOrderId: string,
    sourceLocationId?: string,
    dto?: Partial<CreateDispatchDto>,
    userId?: string,
  ): Promise<DispatchResponseDto> {
    // Get sales order with all details
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id: salesOrderId },
      include: {
        customer: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        fulfillmentLocation: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                unitPrice: true,
              },
            },
          },
        },
      },
    });

    if (!salesOrder) {
      throw new NotFoundException(`Sales order with ID "${salesOrderId}" not found`);
    }

    // Auto-confirm DRAFT orders when creating dispatch (smart workflow)
    // This eliminates the need for manual confirmation step
    if (salesOrder.status === SalesOrderStatus.DRAFT) {
      // Auto-confirm the order (this will reserve stock)
      await this.salesOrderService.updateStatus(salesOrderId, SalesOrderStatus.CONFIRMED);
      
      // Refresh sales order data to get updated status
      const updatedSalesOrder = await this.prisma.salesOrder.findUnique({
        where: { id: salesOrderId },
        include: {
          customer: {
            select: {
              id: true,
              displayName: true,
              companyName: true,
              email: true,
            },
          },
          fulfillmentLocation: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  unitPrice: true,
                },
              },
            },
          },
        },
      });
      
      if (updatedSalesOrder) {
        salesOrder.status = updatedSalesOrder.status;
      }
    }

    // Use fulfillment location if not provided
    const dispatchLocationId = sourceLocationId || salesOrder.fulfillmentLocationId;
    if (!dispatchLocationId) {
      throw new BadRequestException(
        'Source location is required. Either provide sourceLocationId or ensure sales order has fulfillmentLocationId',
      );
    }

    // Check if dispatch already exists
    const existingDispatch = await this.prisma.dispatch.findFirst({
      where: { salesOrderId },
    });
    if (existingDispatch) {
      throw new BadRequestException(
        `Dispatch already exists for sales order ${salesOrder.orderNumber}`,
      );
    }

    // Auto-populate dispatch from sales order
    const dispatchDto: CreateDispatchDto = {
      salesOrderId: salesOrder.id,
      sourceLocationId: dispatchLocationId,
      status: dto?.status || DispatchStatus.PREPARING,
      dispatchDate: dto?.dispatchDate || new Date().toISOString().split('T')[0],
      items: salesOrder.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        description: item.description || undefined,
      })),
      // Override with any provided values
      ...dto,
    };

    return this.create(dispatchDto, userId);
  }

  /**
   * Create a new dispatch
   */
  async create(dto: CreateDispatchDto, userId?: string): Promise<DispatchResponseDto> {
    // Validate sales order exists
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id: dto.salesOrderId },
      include: {
        customer: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
          },
        },
      },
    });
    if (!salesOrder) {
      throw new NotFoundException(`Sales order with ID "${dto.salesOrderId}" not found`);
    }

    // Check if dispatch already exists for this sales order
    const existingDispatch = await this.prisma.dispatch.findFirst({
      where: { salesOrderId: dto.salesOrderId },
    });
    if (existingDispatch) {
      throw new BadRequestException(
        `Dispatch already exists for sales order ${salesOrder.orderNumber}`,
      );
    }

    // Validate dispatch items match sales order items and quantities
    const salesOrderItems = await this.prisma.salesOrderItem.findMany({
      where: { orderId: dto.salesOrderId },
      select: {
        id: true,
        productId: true,
        quantity: true,
      },
    });

    // Check for products not in sales order
    for (const dispatchItem of dto.items) {
      const orderItem = salesOrderItems.find((item) => item.productId === dispatchItem.productId);
      if (!orderItem) {
        throw new BadRequestException(
          `Product ${dispatchItem.productId} is not in sales order ${salesOrder.orderNumber}`,
        );
      }
    }

    // Check quantities don't exceed ordered quantities
    // Get already dispatched quantities for this sales order
    const existingDispatches = await this.prisma.dispatch.findMany({
      where: { salesOrderId: dto.salesOrderId },
      include: {
        items: {
          select: {
            productId: true,
            quantity: true,
          },
        },
      },
    });

    // Calculate already dispatched quantities per product
    const alreadyDispatched = new Map<string, number>();
    for (const existingDispatch of existingDispatches) {
      for (const item of existingDispatch.items) {
        const current = alreadyDispatched.get(item.productId) || 0;
        alreadyDispatched.set(item.productId, current + item.quantity);
      }
    }

    // Validate quantities
    for (const dispatchItem of dto.items) {
      const orderItem = salesOrderItems.find((item) => item.productId === dispatchItem.productId);
      if (!orderItem) continue;

      const alreadyDispatchedQty = alreadyDispatched.get(dispatchItem.productId) || 0;
      const totalToDispatch = alreadyDispatchedQty + dispatchItem.quantity;

      if (totalToDispatch > orderItem.quantity) {
        throw new BadRequestException(
          `Cannot dispatch ${dispatchItem.quantity} units of product ${dispatchItem.productId}. ` +
            `Ordered: ${orderItem.quantity}, Already dispatched: ${alreadyDispatchedQty}, ` +
            `Trying to dispatch: ${dispatchItem.quantity}`,
        );
      }
    }

    // Validate source location exists and is active
    const sourceLocation = await this.prisma.location.findUnique({
      where: { id: dto.sourceLocationId },
      select: { id: true, name: true, isActive: true },
    });

    if (!sourceLocation) {
      throw new NotFoundException(`Source location with ID "${dto.sourceLocationId}" not found`);
    }

    if (!sourceLocation.isActive) {
      throw new BadRequestException(
        `Cannot dispatch from inactive location: ${sourceLocation.name}`,
      );
    }

    // Validate items
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Dispatch must have at least one item');
    }

    // Validate products exist, are active, and get their details
    const productIds = dto.items.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        status: 'ACTIVE', // Only allow dispatching active products
      },
      select: { id: true, name: true, sku: true, unitPrice: true, status: true },
    });

    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missingIds = productIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Products not found or inactive: ${missingIds.join(', ')}`);
    }

    // Additional validation: Check for duplicate product IDs in items
    const uniqueProductIds = new Set(productIds);
    if (uniqueProductIds.size !== productIds.length) {
      throw new BadRequestException(
        'Duplicate products found in dispatch items. Each product can only appear once per dispatch.',
      );
    }

    // Validate item locations if provided and check stock availability
    const locationIds = [
      ...new Set(dto.items.map((item) => item.locationId || dto.sourceLocationId)),
    ];
    const locations = await this.prisma.location.findMany({
      where: { id: { in: locationIds } },
      select: { id: true, name: true, isActive: true },
    });

    // Check stock availability and apply configuration rules
    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) continue;

      const itemLocationId = item.locationId || dto.sourceLocationId;
      const location = locations.find((l) => l.id === itemLocationId);

      if (!location) {
        throw new NotFoundException(`Location with ID "${itemLocationId}" not found`);
      }

      if (!location.isActive) {
        throw new BadRequestException(`Cannot dispatch from inactive location: ${location.name}`);
      }

      // Get current stock in location
      const inventoryLocation = await this.prisma.inventoryLocation.findUnique({
        where: {
          productId_locationId: {
            productId: item.productId,
            locationId: itemLocationId,
          },
        },
        select: {
          quantity: true,
          availableQuantity: true,
        },
      });

      const availableStock = inventoryLocation?.availableQuantity || 0;

      if (availableStock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${product.name} (${product.sku}) in location ${location.name}. Available: ${availableStock}, Required: ${item.quantity}`,
        );
      }

      // Validate stock operation against location configuration
      const stockValidation = await this.configRules.validateStockOperation(
        itemLocationId,
        item.productId,
        -item.quantity, // Negative for dispatch (decreasing stock)
        'dispatch',
      );

      if (!stockValidation.isValid) {
        throw new BadRequestException(stockValidation.error);
      }
    }

    // Prepare dispatch items
    const items = dto.items.map((item) => ({
      productId: item.productId,
      locationId: item.locationId || null, // Use item location or null (will use source location)
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      description: item.description || null,
    }));

    // Generate dispatch number
    const dispatchNumber = await this.generateDispatchNumber();

    // Create dispatch with items
    const dispatch = await this.prisma.dispatch.create({
      data: {
        dispatchNumber,
        salesOrderId: dto.salesOrderId,
        sourceLocationId: dto.sourceLocationId,
        status: dto.status || DispatchStatus.PREPARING,
        dispatchDate: dto.dispatchDate ? new Date(dto.dispatchDate) : new Date(),
        shippedDate: dto.shippedDate ? new Date(dto.shippedDate) : null,
        carrier: dto.carrier,
        trackingNumber: dto.trackingNumber,
        shippingMethod: dto.shippingMethod,
        shippingCost: dto.shippingCost ? dto.shippingCost : null,
        deliveryAddress: dto.deliveryAddress ? dto.deliveryAddress : null,
        deliveryContact: dto.deliveryContact,
        deliveryPhone: dto.deliveryPhone,
        notes: dto.notes,
        internalNotes: dto.internalNotes,
        createdById: userId || '',
        items: {
          create: items,
        },
      },
      include: {
        salesOrder: {
          include: {
            customer: {
              select: {
                id: true,
                displayName: true,
                companyName: true,
              },
            },
          },
        },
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
                unitPrice: true,
              },
            },
          },
        },
      },
    });

    // Update sales order status to IN_PROGRESS if it's still CONFIRMED
    if (salesOrder.status === SalesOrderStatus.CONFIRMED) {
      await this.prisma.salesOrder.update({
        where: { id: dto.salesOrderId },
        data: { status: SalesOrderStatus.IN_PROGRESS },
      });
    }

    // If status is SHIPPED, update inventory immediately and update sales order status
    if (dispatch.status === DispatchStatus.SHIPPED) {
      await this.updateInventoryForDispatch(dispatch.id, userId);
      await this.prisma.salesOrder.update({
        where: { id: dto.salesOrderId },
        data: { status: SalesOrderStatus.SHIPPED },
      });
    } else if (dispatch.status === DispatchStatus.DELIVERED) {
      await this.updateInventoryForDispatch(dispatch.id, userId);
      await this.prisma.salesOrder.update({
        where: { id: dto.salesOrderId },
        data: { status: SalesOrderStatus.DELIVERED },
      });
    }

    return this.mapToResponseDto(dispatch);
  }

  /**
   * Select lots using FEFO (First Expired, First Out) logic
   * Returns array of { lotId, quantity } to dispatch from
   */
  private async selectLotsFEFO(
    productId: string,
    locationId: string,
    quantity: number,
  ): Promise<
    Array<{ lotId: string; quantity: number; lotNumber: string; expiryDate: Date | null }>
  > {
    // Get all available lots for this product-location, ordered by expiry date (FEFO)
    // Lots with expiry dates come first (earliest first), then lots without expiry dates
    const lots = await this.prisma.inventoryLot.findMany({
      where: {
        productId,
        locationId,
        availableQuantity: {
          gt: 0, // Only lots with available quantity
        },
        // Exclude expired lots
        OR: [
          { expiryDate: null }, // No expiry date
          { expiryDate: { gt: new Date() } }, // Not expired
        ],
      },
      orderBy: [
        { expiryDate: 'asc' }, // Earliest expiry first (nulls last in PostgreSQL)
      ],
    });

    if (lots.length === 0) {
      throw new BadRequestException(
        `No available lots found for product ${productId} at location ${locationId}`,
      );
    }

    // Calculate total available quantity
    const totalAvailable = lots.reduce((sum, lot) => sum + lot.availableQuantity, 0);
    if (totalAvailable < quantity) {
      throw new BadRequestException(
        `Insufficient stock. Available: ${totalAvailable}, Required: ${quantity}`,
      );
    }

    // Select lots using FEFO (First Expired, First Out)
    const selectedLots: Array<{
      lotId: string;
      quantity: number;
      lotNumber: string;
      expiryDate: Date | null;
    }> = [];
    let remainingQuantity = quantity;

    for (const lot of lots) {
      if (remainingQuantity <= 0) break;

      const quantityFromLot = Math.min(remainingQuantity, lot.availableQuantity);
      selectedLots.push({
        lotId: lot.id,
        quantity: quantityFromLot,
        lotNumber: lot.lotNumber,
        expiryDate: lot.expiryDate,
      });
      remainingQuantity -= quantityFromLot;
    }

    return selectedLots;
  }

  /**
   * Update inventory when dispatch is shipped (location-aware with configuration rules and FEFO lot tracking)
   */
  private async updateInventoryForDispatch(dispatchId: string, userId?: string): Promise<void> {
    const dispatch = await this.prisma.dispatch.findUnique({
      where: { id: dispatchId },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, sku: true, costingMethod: true },
            },
            lotItems: {
              include: {
                lot: {
                  select: {
                    id: true,
                    lotNumber: true,
                    expiryDate: true,
                    availableQuantity: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!dispatch) {
      throw new NotFoundException(`Dispatch with ID "${dispatchId}" not found`);
    }

    // Update inventory for each item using StockService
    for (const item of dispatch.items) {
      const locationId = item.locationId || dispatch.sourceLocationId;

      if (!locationId) {
        throw new BadRequestException(`No location specified for dispatch item ${item.id}`);
      }

      // Check if lot items already exist (from manual lot selection)
      let lotItems = item.lotItems;

      // If no lot items exist, use FEFO to select lots automatically
      if (!lotItems || lotItems.length === 0) {
        const selectedLots = await this.selectLotsFEFO(item.productId, locationId, item.quantity);

        // Create DispatchItemLot records
        for (const selectedLot of selectedLots) {
          await this.prisma.dispatchItemLot.create({
            data: {
              dispatchItemId: item.id,
              lotId: selectedLot.lotId,
              quantity: selectedLot.quantity,
            },
          });
        }

        // Reload lot items
        lotItems = await this.prisma.dispatchItemLot.findMany({
          where: { dispatchItemId: item.id },
          include: {
            lot: {
              select: {
                id: true,
                lotNumber: true,
                expiryDate: true,
                availableQuantity: true,
              },
            },
          },
        });
      }

      // Prepare lot items for StockService
      const lotItemsForStock = lotItems.map((li) => ({
        lotId: li.lotId,
        quantity: li.quantity,
      }));

      // Decrease stock using StockService
      // StockService handles validation, lot updates, inventory updates, and transactions
      await this.stockService.decreaseStock(
        item.productId,
        locationId,
        item.quantity,
        {
          userId: userId || dispatch.createdById,
          reason: 'Dispatch',
          referenceId: dispatchId,
          lotSelection: 'MANUAL', // We've already selected lots
          lotItems: lotItemsForStock,
        },
      );

      // Calculate and store COGS
      // COGS is calculated from the lot items that were selected/created
      const cogsResult = await this.costingService.calculateCOGSFromLotItems(item.id);

      // Update DispatchItem with COGS information
      await this.prisma.dispatchItem.update({
        where: { id: item.id },
        data: {
          unitCost: cogsResult.unitCost,
          totalCost: cogsResult.totalCost,
          costingMethod: item.product.costingMethod,
        },
      });
    }
  }

  /**
   * Find all dispatches with pagination and filtering
   */
  async findAll(query: DispatchQueryDto): Promise<DispatchListResponseDto> {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.DispatchWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.salesOrderId) {
      where.salesOrderId = query.salesOrderId;
    }

    if (query.dateFrom || query.dateTo) {
      where.dispatchDate = {};
      if (query.dateFrom) {
        where.dispatchDate.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        where.dispatchDate.lte = new Date(query.dateTo);
      }
    }

    if (query.search) {
      where.OR = [
        { dispatchNumber: { contains: query.search, mode: 'insensitive' } },
        { trackingNumber: { contains: query.search, mode: 'insensitive' } },
        { salesOrder: { orderNumber: { contains: query.search, mode: 'insensitive' } } },
        {
          salesOrder: {
            customer: { displayName: { contains: query.search, mode: 'insensitive' } },
          },
        },
      ];
    }

    const [dispatches, total] = await Promise.all([
      this.prisma.dispatch.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [query.sortBy || 'dispatchDate']: query.sortOrder || 'desc',
        },
        include: {
          sourceLocation: {
            select: {
              id: true,
              name: true,
            },
          },
          salesOrder: {
            include: {
              customer: {
                select: {
                  id: true,
                  displayName: true,
                  companyName: true,
                },
              },
            },
          },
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
                  unitPrice: true,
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
      this.prisma.dispatch.count({ where }),
    ]);

    return {
      items: dispatches.map((dispatch) => this.mapToResponseDto(dispatch)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Find one dispatch by ID
   */
  async findOne(id: string): Promise<DispatchResponseDto> {
    const dispatch = await this.prisma.dispatch.findUnique({
      where: { id },
      include: {
        sourceLocation: {
          select: {
            id: true,
            name: true,
          },
        },
        salesOrder: {
          include: {
            customer: {
              select: {
                id: true,
                displayName: true,
                companyName: true,
              },
            },
          },
        },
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
                unitPrice: true,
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

    if (!dispatch) {
      throw new NotFoundException(`Dispatch with ID "${id}" not found`);
    }

    return this.mapToResponseDto(dispatch);
  }

  /**
   * Update dispatch
   */
  async update(id: string, dto: UpdateDispatchDto, userId?: string): Promise<DispatchResponseDto> {
    const dispatch = await this.prisma.dispatch.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!dispatch) {
      throw new NotFoundException(`Dispatch with ID "${id}" not found`);
    }

    // If status is changing to SHIPPED, update inventory
    if (dto.status === DispatchStatus.SHIPPED && dispatch.status !== DispatchStatus.SHIPPED) {
      await this.updateInventoryForDispatch(id, userId);
    }

    // If updating items, validate products
    if (dto.items && dto.items.length > 0) {
      const productIds = dto.items.map((item) => item.productId);
      const products = await this.prisma.product.findMany({
        where: { id: { in: productIds } },
      });

      if (products.length !== productIds.length) {
        const foundIds = products.map((p) => p.id);
        const missingIds = productIds.filter((id) => !foundIds.includes(id));
        throw new NotFoundException(`Products not found: ${missingIds.join(', ')}`);
      }
    }

    // Update dispatch
    const updated = await this.prisma.dispatch.update({
      where: { id },
      data: {
        status: dto.status,
        dispatchDate: dto.dispatchDate ? new Date(dto.dispatchDate) : undefined,
        shippedDate: dto.shippedDate ? new Date(dto.shippedDate) : undefined,
        deliveredDate: dto.deliveredDate ? new Date(dto.deliveredDate) : undefined,
        carrier: dto.carrier,
        trackingNumber: dto.trackingNumber,
        shippingMethod: dto.shippingMethod,
        shippingCost: dto.shippingCost,
        deliveryAddress: dto.deliveryAddress,
        deliveryContact: dto.deliveryContact,
        deliveryPhone: dto.deliveryPhone,
        notes: dto.notes,
        internalNotes: dto.internalNotes,
        ...(dto.items && {
          items: {
            deleteMany: {},
            create: dto.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              description: item.description || null,
            })),
          },
        }),
      },
      include: {
        salesOrder: {
          include: {
            customer: {
              select: {
                id: true,
                displayName: true,
                companyName: true,
              },
            },
          },
        },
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
                unitPrice: true,
              },
            },
          },
        },
      },
    });

    // Update sales order status based on dispatch status
    if (dto.status && dto.status !== dispatch.status) {
      let salesOrderStatus: SalesOrderStatus | undefined;
      if (dto.status === DispatchStatus.SHIPPED || dto.status === DispatchStatus.IN_TRANSIT) {
        salesOrderStatus = SalesOrderStatus.SHIPPED;
      } else if (dto.status === DispatchStatus.DELIVERED) {
        salesOrderStatus = SalesOrderStatus.DELIVERED;
        // Auto-set deliveredDate if not provided
        if (!dto.deliveredDate) {
          await this.prisma.dispatch.update({
            where: { id },
            data: { deliveredDate: new Date() },
          });
        }
      }

      if (salesOrderStatus) {
        await this.prisma.salesOrder.update({
          where: { id: updated.salesOrderId },
          data: { status: salesOrderStatus },
        });
      }
    }

    return this.mapToResponseDto(updated);
  }

  /**
   * Update dispatch status
   */
  async updateStatus(
    id: string,
    status: DispatchStatus,
    userId?: string,
  ): Promise<DispatchResponseDto> {
    const dispatch = await this.prisma.dispatch.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!dispatch) {
      throw new NotFoundException(`Dispatch with ID "${id}" not found`);
    }

    // If status is changing to SHIPPED, update inventory and sales order status
    if (status === DispatchStatus.SHIPPED && dispatch.status !== DispatchStatus.SHIPPED) {
      await this.updateInventoryForDispatch(id, userId);

      // Update sales order status to SHIPPED
      const dispatchWithOrder = await this.prisma.dispatch.findUnique({
        where: { id },
        select: { salesOrderId: true },
      });
      if (dispatchWithOrder) {
        await this.prisma.salesOrder.update({
          where: { id: dispatchWithOrder.salesOrderId },
          data: { status: SalesOrderStatus.SHIPPED },
        });
      }
    }

    // If status is changing to DELIVERED, update sales order status
    if (status === DispatchStatus.DELIVERED && dispatch.status !== DispatchStatus.DELIVERED) {
      const dispatchWithOrder = await this.prisma.dispatch.findUnique({
        where: { id },
        select: { salesOrderId: true },
      });
      if (dispatchWithOrder) {
        await this.prisma.salesOrder.update({
          where: { id: dispatchWithOrder.salesOrderId },
          data: { status: SalesOrderStatus.DELIVERED },
        });
      }
    }

    return this.update(id, { status });
  }

  /**
   * Delete dispatch
   */
  async remove(id: string): Promise<void> {
    const dispatch = await this.prisma.dispatch.findUnique({
      where: { id },
    });

    if (!dispatch) {
      throw new NotFoundException(`Dispatch with ID "${id}" not found`);
    }

    await this.prisma.dispatch.delete({
      where: { id },
    });
  }

  /**
   * Map Prisma dispatch to response DTO
   */
  private mapToResponseDto(dispatch: any): DispatchResponseDto {
    return {
      id: dispatch.id,
      dispatchNumber: dispatch.dispatchNumber,
      salesOrderId: dispatch.salesOrderId,
      salesOrderNumber: dispatch.salesOrder.orderNumber,
      customerId: dispatch.salesOrder.customer.id,
      customerName:
        dispatch.salesOrder.customer.displayName ||
        dispatch.salesOrder.customer.companyName ||
        'Unknown',
      status: dispatch.status,
      dispatchDate: dispatch.dispatchDate,
      shippedDate: dispatch.shippedDate,
      deliveredDate: dispatch.deliveredDate,
      carrier: dispatch.carrier,
      trackingNumber: dispatch.trackingNumber,
      shippingMethod: dispatch.shippingMethod,
      shippingCost: dispatch.shippingCost ? Number(dispatch.shippingCost) : undefined,
      deliveryAddress: dispatch.deliveryAddress as Record<string, any> | undefined,
      deliveryContact: dispatch.deliveryContact,
      deliveryPhone: dispatch.deliveryPhone,
      notes: dispatch.notes,
      internalNotes: dispatch.internalNotes,
      createdById: dispatch.createdById,
      createdByName: `${dispatch.createdBy.firstName} ${dispatch.createdBy.lastName}`,
      createdAt: dispatch.createdAt,
      updatedAt: dispatch.updatedAt,
      sourceLocationId: dispatch.sourceLocationId || '',
      sourceLocationName: dispatch.sourceLocation?.name,
      items: dispatch.items.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        productSku: item.product.sku,
        locationId: item.locationId,
        locationName: item.location?.name,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        unitCost: item.unitCost ? Number(item.unitCost) : undefined,
        totalCost: item.totalCost ? Number(item.totalCost) : undefined,
        costingMethod: item.costingMethod || undefined,
        description: item.description,
        createdAt: item.createdAt,
      })),
    };
  }
}
