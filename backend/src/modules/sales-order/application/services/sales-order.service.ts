import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateSalesOrderDto } from '../../presentation/dtos/sales-order/create-sales-order.dto';
import { UpdateSalesOrderDto } from '../../presentation/dtos/sales-order/update-sales-order.dto';
import { SalesOrderQueryDto } from '../../presentation/dtos/sales-order/sales-order-query.dto';
import {
  SalesOrderResponseDto,
  SalesOrderListResponseDto,
  SalesOrderItemResponseDto,
} from '../../presentation/dtos/sales-order/sales-order-response.dto';
import { StockService } from '../../../inventory/application/services/stock.service';
import { Prisma, SalesOrderStatus } from '@prisma/client';

@Injectable()
export class SalesOrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stockService: StockService,
  ) {}

  /**
   * Generate unique sales order number
   */
  private async generateOrderNumber(): Promise<string> {
    const prefix = 'SO';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of sales orders this month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const count = await this.prisma.salesOrder.count({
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
   * Create a new sales order
   */
  async create(dto: CreateSalesOrderDto, userId?: string): Promise<SalesOrderResponseDto> {
    // Validate customer exists
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID "${dto.customerId}" not found`);
    }

    // Validate fulfillment location if provided
    if (dto.fulfillmentLocationId) {
      const location = await this.prisma.location.findUnique({
        where: { id: dto.fulfillmentLocationId },
        select: { id: true, name: true, isActive: true },
      });
      if (!location) {
        throw new NotFoundException(
          `Fulfillment location with ID "${dto.fulfillmentLocationId}" not found`,
        );
      }
      if (!location.isActive) {
        throw new BadRequestException(
          `Cannot create sales order for inactive location: ${location.name}`,
        );
      }
    }

    // Validate items
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Sales order must have at least one item');
    }

    // Validate products exist, are active, and get their details
    const productIds = dto.items.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        status: 'ACTIVE', // Only allow active products
      },
      select: {
        id: true,
        name: true,
        sku: true,
        unitPrice: true,
        status: true,
        trackInventory: true,
      },
    });

    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missingIds = productIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Products not found or inactive: ${missingIds.join(', ')}`);
    }

    // Validate that products requiring inventory tracking have inventory
    for (const product of products) {
      if (product.trackInventory) {
        // Check if product has any inventory locations
        const hasInventory = await this.prisma.inventoryLocation.findFirst({
          where: { productId: product.id },
          select: { id: true },
        });

        if (!hasInventory) {
          throw new BadRequestException(
            `Product ${product.name} (${product.sku}) requires inventory tracking but has no inventory at any location. Please receive inventory first.`,
          );
        }
      }
    }

    // Check inventory availability if fulfillment location is provided
    if (dto.fulfillmentLocationId) {
      for (const item of dto.items) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) continue;

        // Get inventory at fulfillment location
        const inventoryLocation = await this.prisma.inventoryLocation.findUnique({
          where: {
            productId_locationId: {
              productId: item.productId,
              locationId: dto.fulfillmentLocationId,
            },
          },
          select: {
            quantity: true,
            reservedQuantity: true,
            availableQuantity: true,
          },
        });

        const availableStock = inventoryLocation?.availableQuantity || 0;

        if (availableStock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for product ${product.name} (${product.sku}) in fulfillment location. Available: ${availableStock}, Required: ${item.quantity}`,
          );
        }
      }
    } else {
      // If no fulfillment location, check total inventory across all locations
      for (const item of dto.items) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) continue;

        // Get total available inventory across all locations
        const inventoryLocations = await this.prisma.inventoryLocation.findMany({
          where: { productId: item.productId },
          select: { availableQuantity: true },
        });

        const totalAvailable = inventoryLocations.reduce(
          (sum, inv) => sum + inv.availableQuantity,
          0,
        );

        if (totalAvailable < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for product ${product.name} (${product.sku}). Total available across all locations: ${totalAvailable}, Required: ${item.quantity}`,
          );
        }
      }
    }

    // Calculate item totals
    const items = dto.items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) throw new BadRequestException(`Product ${item.productId} not found`);

      const itemSubtotal = item.quantity * Number(item.unitPrice);
      const itemDiscount = item.discount || 0;
      const itemTotal = itemSubtotal - itemDiscount;

      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount || 0,
        taxRate: item.taxRate || null,
        totalPrice: itemTotal,
        description: item.description || null,
      };
    });

    // Calculate subtotal (sum of all item totals)
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);

    // Apply order-level discount, shipping, and adjustment
    const orderDiscount = dto.discount || 0;
    const shippingCharges = dto.shippingCharges || 0;
    const adjustment = dto.adjustment || 0;
    const totalAmount = subtotal - orderDiscount + shippingCharges + adjustment;

    // Generate order number
    const orderNumber = await this.generateOrderNumber();

    // Determine initial status - auto-confirm if requested and stock is available
    let initialStatus: SalesOrderStatus = SalesOrderStatus.DRAFT;
    if (dto.autoConfirm) {
      // If auto-confirm is requested, verify stock is available
      // (Stock validation already done above, so we can safely confirm)
      initialStatus = SalesOrderStatus.CONFIRMED;
    }

    // Create sales order with items
    const salesOrder = await this.prisma.salesOrder.create({
      data: {
        orderNumber,
        customerId: dto.customerId,
        fulfillmentLocationId: dto.fulfillmentLocationId || null,
        status: initialStatus,
        orderDate: dto.orderDate ? new Date(dto.orderDate) : new Date(),
        expectedShipmentDate: dto.expectedShipmentDate ? new Date(dto.expectedShipmentDate) : null,
        referenceNumber: dto.referenceNumber,
        paymentTerms: dto.paymentTerms,
        deliveryMethod: dto.deliveryMethod,
        salesperson: dto.salesperson,
        subtotal,
        discount: orderDiscount,
        shippingCharges,
        adjustment,
        totalAmount,
        customerNotes: dto.customerNotes,
        termsConditions: dto.termsConditions,
        notes: dto.notes,
        createdById: userId || '',
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            taxRate: item.taxRate,
            totalPrice: item.totalPrice,
            description: item.description,
          })),
        },
      },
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
        createdBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // If auto-confirmed, reserve stock immediately
    if (initialStatus === SalesOrderStatus.CONFIRMED) {
      await this.reserveStockForOrder(salesOrder.id);
    }

    return this.mapToResponseDto(salesOrder);
  }

  /**
   * Get all sales orders with pagination and filtering
   */
  async findAll(query: SalesOrderQueryDto): Promise<SalesOrderListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.SalesOrderWhereInput = {};

    // Search filter
    if (query.search) {
      where.OR = [
        { orderNumber: { contains: query.search, mode: 'insensitive' } },
        { customer: { displayName: { contains: query.search, mode: 'insensitive' } } },
        { customer: { companyName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    // Status filter
    if (query.status) {
      where.status = query.status;
    }

    // Customer filter
    if (query.customerId) {
      where.customerId = query.customerId;
    }

    // Date range filter
    if (query.orderDateFrom || query.orderDateTo) {
      where.orderDate = {};
      if (query.orderDateFrom) {
        where.orderDate.gte = new Date(query.orderDateFrom);
      }
      if (query.orderDateTo) {
        where.orderDate.lte = new Date(query.orderDateTo);
      }
    }

    // Sort
    const orderBy: Prisma.SalesOrderOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy as keyof Prisma.SalesOrderOrderByWithRelationInput] =
        query.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [salesOrders, total] = await Promise.all([
      this.prisma.salesOrder.findMany({
        where,
        skip,
        take: limit,
        orderBy,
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
      }),
      this.prisma.salesOrder.count({ where }),
    ]);

    return {
      items: salesOrders.map((order) => this.mapToResponseDto(order)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get sales order by ID
   */
  async findOne(id: string): Promise<SalesOrderResponseDto> {
    const salesOrder = await this.prisma.salesOrder.findUnique({
      where: { id },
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
      throw new NotFoundException(`Sales order with ID "${id}" not found`);
    }

    return this.mapToResponseDto(salesOrder);
  }

  /**
   * Update sales order
   */
  async update(id: string, dto: UpdateSalesOrderDto): Promise<SalesOrderResponseDto> {
    const existingOrder = await this.prisma.salesOrder.findUnique({
      where: { id },
    });

    if (!existingOrder) {
      throw new NotFoundException(`Sales order with ID "${id}" not found`);
    }

    // Prevent updates to delivered/cancelled orders
    if (
      existingOrder.status === SalesOrderStatus.DELIVERED ||
      existingOrder.status === SalesOrderStatus.CANCELLED
    ) {
      throw new BadRequestException(
        `Cannot update sales order with status "${existingOrder.status}"`,
      );
    }

    const updateData: Prisma.SalesOrderUpdateInput = {};

    if (dto.customerId !== undefined) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: dto.customerId },
      });
      if (!customer) {
        throw new NotFoundException(`Customer with ID "${dto.customerId}" not found`);
      }
      updateData.customer = {
        connect: { id: dto.customerId },
      };
    }

    if (dto.orderDate !== undefined) {
      updateData.orderDate = new Date(dto.orderDate);
    }

    if (dto.expectedShipmentDate !== undefined) {
      updateData.expectedShipmentDate = dto.expectedShipmentDate
        ? new Date(dto.expectedShipmentDate)
        : null;
    }

    if (dto.referenceNumber !== undefined) {
      updateData.referenceNumber = dto.referenceNumber;
    }

    if (dto.paymentTerms !== undefined) {
      updateData.paymentTerms = dto.paymentTerms;
    }

    if (dto.deliveryMethod !== undefined) {
      updateData.deliveryMethod = dto.deliveryMethod;
    }

    if (dto.salesperson !== undefined) {
      updateData.salesperson = dto.salesperson;
    }

    if (dto.customerNotes !== undefined) {
      updateData.customerNotes = dto.customerNotes;
    }

    if (dto.termsConditions !== undefined) {
      updateData.termsConditions = dto.termsConditions;
    }

    if (dto.notes !== undefined) {
      updateData.notes = dto.notes;
    }

    // Update items if provided
    if (dto.items && dto.items.length > 0) {
      // Validate products
      const productIds = dto.items.map((item) => item.productId);
      const products = await this.prisma.product.findMany({
        where: { id: { in: productIds } },
      });

      if (products.length !== productIds.length) {
        throw new NotFoundException('One or more products not found');
      }

      // Delete existing items
      await this.prisma.salesOrderItem.deleteMany({
        where: { orderId: id },
      });

      // Calculate new totals
      const items = dto.items.map((item) => {
        const itemSubtotal = item.quantity * Number(item.unitPrice);
        const itemDiscount = item.discount || 0;
        return {
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          taxRate: item.taxRate || null,
          totalPrice: itemSubtotal - itemDiscount,
          description: item.description || null,
        };
      });

      const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
      const orderDiscount = dto.discount || 0;
      const shippingCharges = dto.shippingCharges || 0;
      const adjustment = dto.adjustment || 0;
      const totalAmount = subtotal - orderDiscount + shippingCharges + adjustment;

      updateData.subtotal = subtotal;
      updateData.discount = orderDiscount;
      updateData.shippingCharges = shippingCharges;
      updateData.adjustment = adjustment;
      updateData.totalAmount = totalAmount;

      // Create new items
      updateData.items = {
        create: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
          taxRate: item.taxRate,
          totalPrice: item.totalPrice,
          description: item.description,
        })),
      };
    } else {
      // Update totals if discount/shipping/adjustment changed
      if (
        dto.discount !== undefined ||
        dto.shippingCharges !== undefined ||
        dto.adjustment !== undefined
      ) {
        const subtotal = Number(existingOrder.subtotal);
        const discount =
          dto.discount !== undefined ? dto.discount : Number(existingOrder.discount || 0);
        const shippingCharges =
          dto.shippingCharges !== undefined
            ? dto.shippingCharges
            : Number(existingOrder.shippingCharges || 0);
        const adjustment =
          dto.adjustment !== undefined ? dto.adjustment : Number(existingOrder.adjustment || 0);
        const totalAmount = subtotal - discount + shippingCharges + adjustment;

        updateData.discount = discount;
        updateData.shippingCharges = shippingCharges;
        updateData.adjustment = adjustment;
        updateData.totalAmount = totalAmount;
      }
    }

    const salesOrder = await this.prisma.salesOrder.update({
      where: { id },
      data: updateData,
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

    return this.mapToResponseDto(salesOrder);
  }

  /**
   * Reserve stock for a sales order (when status changes to CONFIRMED)
   * Now uses StockService for centralized stock operations
   */
  private async reserveStockForOrder(orderId: string): Promise<void> {
    const order = await this.prisma.salesOrder.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order || !order.fulfillmentLocationId) {
      return; // No location to reserve from
    }

    // Get user ID from order (fallback to empty string if not available)
    const userId = order.createdById || '';

    for (const item of order.items) {
      // Reserve stock at fulfillment location using StockService
      await this.stockService.reserveStock(
        item.productId,
        order.fulfillmentLocationId,
        item.quantity,
        {
          userId,
          reason: 'Sales Order Reservation',
          referenceId: orderId,
        },
      );
    }
  }

  /**
   * Release reserved stock for a sales order (when status changes to CANCELLED)
   * Now uses StockService for centralized stock operations
   */
  private async releaseStockForOrder(orderId: string): Promise<void> {
    const order = await this.prisma.salesOrder.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order || !order.fulfillmentLocationId) {
      return; // No location to release from
    }

    // Get user ID from order (fallback to empty string if not available)
    const userId = order.createdById || '';

    for (const item of order.items) {
      // Release reserved stock at fulfillment location using StockService
      await this.stockService.releaseReservation(
        item.productId,
        order.fulfillmentLocationId,
        item.quantity,
        {
          userId,
          reason: 'Sales Order Cancellation',
          referenceId: orderId,
        },
      );
    }
  }

  /**
   * Update sales order status
   */
  async updateStatus(id: string, status: SalesOrderStatus): Promise<SalesOrderResponseDto> {
    const order = await this.prisma.salesOrder.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException(`Sales order with ID "${id}" not found`);
    }

    // Validate status transition
    // Allow direct transition from DRAFT to CONFIRMED (PENDING is optional)
    const validTransitions: Record<SalesOrderStatus, SalesOrderStatus[]> = {
      [SalesOrderStatus.DRAFT]: [SalesOrderStatus.PENDING, SalesOrderStatus.CONFIRMED, SalesOrderStatus.CANCELLED],
      [SalesOrderStatus.PENDING]: [SalesOrderStatus.CONFIRMED, SalesOrderStatus.CANCELLED],
      [SalesOrderStatus.CONFIRMED]: [SalesOrderStatus.IN_PROGRESS, SalesOrderStatus.CANCELLED],
      [SalesOrderStatus.IN_PROGRESS]: [SalesOrderStatus.SHIPPED, SalesOrderStatus.CANCELLED],
      [SalesOrderStatus.SHIPPED]: [SalesOrderStatus.DELIVERED, SalesOrderStatus.CANCELLED],
      [SalesOrderStatus.DELIVERED]: [],
      [SalesOrderStatus.CANCELLED]: [],
    };

    const allowedStatuses = validTransitions[order.status];
    if (!allowedStatuses.includes(status)) {
      throw new BadRequestException(
        `Cannot transition from "${order.status}" to "${status}". Allowed transitions: ${allowedStatuses.join(', ')}`,
      );
    }

    // Handle stock reservation/release
    if (status === SalesOrderStatus.CONFIRMED && order.status !== SalesOrderStatus.CONFIRMED) {
      // Reserve stock when confirming order
      await this.reserveStockForOrder(id);
    } else if (
      status === SalesOrderStatus.CANCELLED &&
      order.status === SalesOrderStatus.CONFIRMED
    ) {
      // Release reserved stock when cancelling a confirmed order
      await this.releaseStockForOrder(id);
    }

    const updatedOrder = await this.prisma.salesOrder.update({
      where: { id },
      data: { status },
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

    return this.mapToResponseDto(updatedOrder);
  }

  /**
   * Delete sales order
   */
  async remove(id: string): Promise<void> {
    const order = await this.prisma.salesOrder.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException(`Sales order with ID "${id}" not found`);
    }

    // Prevent deletion of delivered orders or orders with invoices
    if (order.status === SalesOrderStatus.DELIVERED) {
      throw new BadRequestException('Cannot delete a delivered sales order');
    }

    const invoiceCount = await this.prisma.invoice.count({
      where: { salesOrderId: id },
    });

    if (invoiceCount > 0) {
      throw new BadRequestException('Cannot delete sales order with existing invoices');
    }

    await this.prisma.salesOrder.delete({
      where: { id },
    });
  }

  /**
   * Map Prisma sales order to response DTO
   */
  private mapToResponseDto(order: any): SalesOrderResponseDto {
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      customer: order.customer || null,
      fulfillmentLocationId: order.fulfillmentLocationId || null,
      fulfillmentLocation: order.fulfillmentLocation || null,
      status: order.status,
      orderDate: order.orderDate,
      expectedShipmentDate: order.expectedShipmentDate,
      referenceNumber: order.referenceNumber,
      paymentTerms: order.paymentTerms,
      deliveryMethod: order.deliveryMethod,
      salesperson: order.salesperson,
      subtotal: Number(order.subtotal),
      discount: order.discount ? Number(order.discount) : null,
      shippingCharges: order.shippingCharges ? Number(order.shippingCharges) : null,
      adjustment: order.adjustment ? Number(order.adjustment) : null,
      totalAmount: Number(order.totalAmount),
      customerNotes: order.customerNotes,
      termsConditions: order.termsConditions,
      notes: order.notes,
      createdById: order.createdById,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        product: item.product || null,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        discount: item.discount ? Number(item.discount) : null,
        taxRate: item.taxRate ? Number(item.taxRate) : null,
        totalPrice: Number(item.totalPrice),
        description: item.description,
        createdAt: item.createdAt,
      })),
    };
  }
}
