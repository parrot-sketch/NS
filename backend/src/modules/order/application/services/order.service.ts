import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateOrderDto } from '../../presentation/dtos/order/create-order.dto';
import { UpdateOrderDto } from '../../presentation/dtos/order/update-order.dto';
import { OrderQueryDto } from '../../presentation/dtos/order/order-query.dto';
import {
  OrderResponseDto,
  OrderListResponseDto,
  OrderItemResponseDto,
} from '../../presentation/dtos/order/order-response.dto';
import { Prisma, OrderStatus } from '@prisma/client';

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate unique order number
   */
  private async generateOrderNumber(): Promise<string> {
    const prefix = 'PO';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of orders this month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const count = await this.prisma.order.count({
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
   * Create a new purchase order
   */
  async create(dto: CreateOrderDto, userId?: string): Promise<OrderResponseDto> {
    // Validate supplier exists
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: dto.supplierId },
    });
    if (!supplier) {
      throw new NotFoundException(`Supplier with ID "${dto.supplierId}" not found`);
    }

    // Validate items
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Order must have at least one item');
    }

    // Validate products exist and get their details
    const productIds = dto.items.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, sku: true, unitPrice: true },
    });

    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missingIds = productIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Products not found: ${missingIds.join(', ')}`);
    }

    // Calculate totals
    const items = dto.items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) throw new BadRequestException(`Product ${item.productId} not found`);

      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.quantity * Number(item.unitPrice),
      };
    });

    const totalAmount = items.reduce((sum, item) => sum + item.totalPrice, 0);

    // Generate order number
    const orderNumber = await this.generateOrderNumber();

    // Create order with items
    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        supplierId: dto.supplierId,
        status: OrderStatus.PENDING,
        orderDate: dto.orderDate ? new Date(dto.orderDate) : new Date(),
        expectedDeliveryDate: dto.expectedDeliveryDate ? new Date(dto.expectedDeliveryDate) : null,
        totalAmount,
        notes: dto.notes,
        createdById: userId || '',
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
          })),
        },
      },
      include: {
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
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

    return this.mapToResponseDto(order);
  }

  /**
   * Get all orders with pagination and filtering
   */
  async findAll(query: OrderQueryDto): Promise<OrderListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    // Search filter
    if (query.search) {
      where.OR = [
        { orderNumber: { contains: query.search, mode: 'insensitive' } },
        { supplier: { displayName: { contains: query.search, mode: 'insensitive' } } },
        { supplier: { companyName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    // Status filter
    if (query.status) {
      where.status = query.status;
    }

    // Supplier filter
    if (query.supplierId) {
      where.supplierId = query.supplierId;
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
    const orderBy: Prisma.OrderOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy as keyof Prisma.OrderOrderByWithRelationInput] =
        query.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          supplier: {
            select: {
              id: true,
              displayName: true,
              companyName: true,
              email: true,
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
      this.prisma.order.count({ where }),
    ]);

    return {
      items: orders.map((order) => this.mapToResponseDto(order)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get order by ID
   */
  async findOne(id: string): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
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

    if (!order) {
      throw new NotFoundException(`Order with ID "${id}" not found`);
    }

    return this.mapToResponseDto(order);
  }

  /**
   * Update order
   */
  async update(id: string, dto: UpdateOrderDto): Promise<OrderResponseDto> {
    const existingOrder = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!existingOrder) {
      throw new NotFoundException(`Order with ID "${id}" not found`);
    }

    // Prevent updates to received/cancelled orders
    if (
      existingOrder.status === OrderStatus.RECEIVED ||
      existingOrder.status === OrderStatus.CANCELLED
    ) {
      throw new BadRequestException(`Cannot update order with status "${existingOrder.status}"`);
    }

    const updateData: Prisma.OrderUpdateInput = {};

    if (dto.supplierId !== undefined) {
      const supplier = await this.prisma.supplier.findUnique({
        where: { id: dto.supplierId },
      });
      if (!supplier) {
        throw new NotFoundException(`Supplier with ID "${dto.supplierId}" not found`);
      }
      updateData.supplier = {
        connect: { id: dto.supplierId },
      };
    }

    if (dto.orderDate !== undefined) {
      updateData.orderDate = new Date(dto.orderDate);
    }

    if (dto.expectedDeliveryDate !== undefined) {
      updateData.expectedDeliveryDate = dto.expectedDeliveryDate
        ? new Date(dto.expectedDeliveryDate)
        : null;
    }

    if (dto.status !== undefined) {
      updateData.status = dto.status;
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
      await this.prisma.orderItem.deleteMany({
        where: { orderId: id },
      });

      // Calculate new totals
      const items = dto.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.quantity * Number(item.unitPrice),
      }));

      const totalAmount = items.reduce((sum, item) => sum + item.totalPrice, 0);
      updateData.totalAmount = totalAmount;

      // Create new items
      updateData.items = {
        create: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        })),
      };
    }

    const order = await this.prisma.order.update({
      where: { id },
      data: updateData,
      include: {
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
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

    return this.mapToResponseDto(order);
  }

  /**
   * Update order status
   */
  async updateStatus(id: string, status: OrderStatus): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID "${id}" not found`);
    }

    // Validate status transition
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.APPROVED, OrderStatus.CANCELLED],
      [OrderStatus.APPROVED]: [OrderStatus.ORDERED, OrderStatus.CANCELLED],
      [OrderStatus.ORDERED]: [OrderStatus.IN_TRANSIT, OrderStatus.CANCELLED],
      [OrderStatus.IN_TRANSIT]: [OrderStatus.RECEIVED, OrderStatus.CANCELLED],
      [OrderStatus.RECEIVED]: [],
      [OrderStatus.CANCELLED]: [],
    };

    const allowedStatuses = validTransitions[order.status];
    if (!allowedStatuses.includes(status)) {
      throw new BadRequestException(
        `Cannot transition from "${order.status}" to "${status}". Allowed transitions: ${allowedStatuses.join(', ')}`,
      );
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id },
      data: { status },
      include: {
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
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
   * Delete order
   */
  async remove(id: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID "${id}" not found`);
    }

    // Prevent deletion of received orders
    if (order.status === OrderStatus.RECEIVED) {
      throw new BadRequestException('Cannot delete a received order');
    }

    await this.prisma.order.delete({
      where: { id },
    });
  }

  /**
   * Map Prisma order to response DTO
   */
  private mapToResponseDto(order: any): OrderResponseDto {
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      supplierId: order.supplierId,
      supplier: order.supplier || null,
      status: order.status,
      orderDate: order.orderDate,
      expectedDeliveryDate: order.expectedDeliveryDate,
      totalAmount: Number(order.totalAmount),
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
        totalPrice: Number(item.totalPrice),
        createdAt: item.createdAt,
      })),
    };
  }
}
