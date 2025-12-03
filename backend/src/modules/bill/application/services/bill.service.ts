import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateBillDto } from '../../presentation/dtos/bill/create-bill.dto';
import { UpdateBillDto } from '../../presentation/dtos/bill/update-bill.dto';
import { BillQueryDto } from '../../presentation/dtos/bill/bill-query.dto';
import {
  BillResponseDto,
  BillListResponseDto,
  BillItemResponseDto,
} from '../../presentation/dtos/bill/bill-response.dto';
import { Prisma, BillStatus } from '@prisma/client';

@Injectable()
export class BillService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate unique bill number
   */
  private async generateBillNumber(): Promise<string> {
    const prefix = 'BILL';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of bills this month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const count = await this.prisma.bill.count({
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
   * Create a new bill
   */
  async create(dto: CreateBillDto, userId?: string): Promise<BillResponseDto> {
    // Validate supplier exists
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: dto.supplierId },
    });
    if (!supplier) {
      throw new NotFoundException(`Supplier with ID "${dto.supplierId}" not found`);
    }

    // Validate order if provided
    if (dto.orderId) {
      const order = await this.prisma.order.findUnique({
        where: { id: dto.orderId },
      });
      if (!order) {
        throw new NotFoundException(`Order with ID "${dto.orderId}" not found`);
      }
    }

    // Validate items
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Bill must have at least one item');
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

      const unitPrice = Number(item.unitPrice);
      const quantity = item.quantity;
      const discount = item.discount ? Number(item.discount) : 0;
      const taxRate = item.taxRate ? Number(item.taxRate) : 0;

      // Calculate item amount: (unitPrice * quantity - discount) * (1 + taxRate/100)
      const subtotal = unitPrice * quantity - discount;
      const taxAmount = subtotal * (taxRate / 100);
      const amount = subtotal + taxAmount;

      return {
        productId: item.productId,
        quantity,
        unitPrice,
        discount: discount || 0,
        taxRate: taxRate || null,
        amount,
        description: item.description,
      };
    });

    const subtotal = items.reduce((sum, item) => {
      const itemSubtotal = item.unitPrice * item.quantity - item.discount;
      return sum + itemSubtotal;
    }, 0);

    const discount = dto.discount ? Number(dto.discount) : 0;
    const adjustment = dto.adjustment ? Number(dto.adjustment) : 0;
    const totalAmount = subtotal - discount + adjustment;

    // Use provided bill number or generate one
    const billNumber = dto.billNumber || (await this.generateBillNumber());

    // Check if bill number already exists
    const existingBill = await this.prisma.bill.findUnique({
      where: { billNumber },
    });
    if (existingBill) {
      throw new BadRequestException(`Bill number "${billNumber}" already exists`);
    }

    // Validate location if provided
    if (dto.locationId) {
      const location = await this.prisma.location.findUnique({
        where: { id: dto.locationId },
        select: { id: true, name: true, isActive: true },
      });

      if (!location) {
        throw new NotFoundException(`Location with ID "${dto.locationId}" not found`);
      }

      if (!location.isActive) {
        throw new BadRequestException(`Cannot create bill for inactive location: ${location.name}`);
      }
    }

    // Create bill with items
    const bill = await this.prisma.bill.create({
      data: {
        billNumber,
        supplierId: dto.supplierId,
        orderId: dto.orderId,
        locationId: dto.locationId,
        status: BillStatus.UNPAID,
        billDate: new Date(dto.billDate),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        paymentTerms: dto.paymentTerms,
        subject: dto.subject,
        taxExclusive: dto.taxExclusive ?? false,
        subtotal,
        discount: discount || 0,
        adjustment: adjustment || 0,
        totalAmount,
        paidAmount: 0,
        notes: dto.notes,
        customerNotes: dto.customerNotes,
        termsConditions: dto.termsConditions,
        createdById: userId || '',
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            taxRate: item.taxRate,
            amount: item.amount,
            description: item.description,
          })),
        },
      },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        order: {
          select: {
            id: true,
            orderNumber: true,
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

    return this.mapToResponseDto(bill);
  }

  /**
   * Get all bills with pagination and filtering
   */
  async findAll(query: BillQueryDto): Promise<BillListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.BillWhereInput = {};

    // Search filter
    if (query.search) {
      where.OR = [
        { billNumber: { contains: query.search, mode: 'insensitive' } },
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

    // Order filter
    if (query.orderId) {
      where.orderId = query.orderId;
    }

    // Location filter
    if (query.locationId) {
      where.locationId = query.locationId;
    }

    // Get total count
    const total = await this.prisma.bill.count({ where });

    // Build include object, handling case where location_id column might not exist
    const baseInclude: any = {
      supplier: {
        select: {
          id: true,
          displayName: true,
          companyName: true,
          email: true,
        },
      },
      order: {
        select: {
          id: true,
          orderNumber: true,
        },
      },
      location: {
        select: {
          id: true,
          name: true,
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
    };

    // Get bills
    const bills = await this.prisma.bill
      .findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [query.sortBy || 'billDate']: query.sortOrder || 'desc',
        },
        include: baseInclude,
      })
      .catch(async (error: any) => {
        // If location_id column doesn't exist, retry without location include
        if (error?.code === 'P2022' && error?.meta?.column?.includes('location_id')) {
          console.warn('Bill location_id column not found, retrying without location include');
          return this.prisma.bill.findMany({
            where,
            skip,
            take: limit,
            orderBy: {
              [query.sortBy || 'billDate']: query.sortOrder || 'desc',
            },
            include: baseInclude,
          });
        }
        throw error;
      });

    return {
      bills: bills.map((bill) => this.mapToResponseDto(bill)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get a single bill by ID
   */
  async findOne(id: string): Promise<BillResponseDto> {
    const bill = await this.prisma.bill.findUnique({
      where: { id },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        order: {
          select: {
            id: true,
            orderNumber: true,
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

    if (!bill) {
      throw new NotFoundException(`Bill with ID "${id}" not found`);
    }

    return this.mapToResponseDto(bill);
  }

  /**
   * Update a bill
   */
  async update(id: string, dto: UpdateBillDto, userId?: string): Promise<BillResponseDto> {
    const bill = await this.prisma.bill.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!bill) {
      throw new NotFoundException(`Bill with ID "${id}" not found`);
    }

    // Validate supplier if provided
    if (dto.supplierId) {
      const supplier = await this.prisma.supplier.findUnique({
        where: { id: dto.supplierId },
      });
      if (!supplier) {
        throw new NotFoundException(`Supplier with ID "${dto.supplierId}" not found`);
      }
    }

    // Validate order if provided
    if (dto.orderId) {
      const order = await this.prisma.order.findUnique({
        where: { id: dto.orderId },
      });
      if (!order) {
        throw new NotFoundException(`Order with ID "${dto.orderId}" not found`);
      }
    }

    // Validate bill number uniqueness if provided
    if (dto.billNumber && dto.billNumber !== bill.billNumber) {
      const existingBill = await this.prisma.bill.findUnique({
        where: { billNumber: dto.billNumber },
      });
      if (existingBill) {
        throw new BadRequestException(`Bill number "${dto.billNumber}" already exists`);
      }
    }

    // Recalculate totals if items are updated
    let updateData: Prisma.BillUpdateInput = {
      ...(dto.supplierId && { supplier: { connect: { id: dto.supplierId } } }),
      ...(dto.orderId && { order: { connect: { id: dto.orderId } } }),
      ...(dto.orderId === null && { order: { disconnect: true } }),
      ...(dto.billNumber && { billNumber: dto.billNumber }),
      ...(dto.billDate && { billDate: new Date(dto.billDate) }),
      ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
      ...(dto.paymentTerms !== undefined && { paymentTerms: dto.paymentTerms }),
      ...(dto.subject !== undefined && { subject: dto.subject }),
      ...(dto.taxExclusive !== undefined && { taxExclusive: dto.taxExclusive }),
      ...(dto.notes !== undefined && { notes: dto.notes }),
      ...(dto.customerNotes !== undefined && { customerNotes: dto.customerNotes }),
      ...(dto.termsConditions !== undefined && { termsConditions: dto.termsConditions }),
    };

    // If items are provided, recalculate totals
    if (dto.items && dto.items.length > 0) {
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

      const items = dto.items.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) throw new BadRequestException(`Product ${item.productId} not found`);

        const unitPrice = Number(item.unitPrice);
        const quantity = item.quantity;
        const discount = item.discount ? Number(item.discount) : 0;
        const taxRate = item.taxRate ? Number(item.taxRate) : 0;

        const subtotal = unitPrice * quantity - discount;
        const taxAmount = subtotal * (taxRate / 100);
        const amount = subtotal + taxAmount;

        return {
          productId: item.productId,
          quantity,
          unitPrice,
          discount: discount || 0,
          taxRate: taxRate || null,
          amount,
          description: item.description,
        };
      });

      const subtotal = items.reduce((sum, item) => {
        const itemSubtotal = item.unitPrice * item.quantity - item.discount;
        return sum + itemSubtotal;
      }, 0);

      const discount = dto.discount ? Number(dto.discount) : 0;
      const adjustment = dto.adjustment ? Number(dto.adjustment) : 0;
      const totalAmount = subtotal - discount + adjustment;

      updateData = {
        ...updateData,
        subtotal,
        discount: discount || 0,
        adjustment: adjustment || 0,
        totalAmount,
        items: {
          deleteMany: {},
          create: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            taxRate: item.taxRate,
            amount: item.amount,
            description: item.description,
          })),
        },
      };
    } else if (dto.discount !== undefined || dto.adjustment !== undefined) {
      // Recalculate total if only discount/adjustment changed
      const currentSubtotal = Number(bill.subtotal);
      const discount =
        dto.discount !== undefined ? Number(dto.discount) : Number(bill.discount || 0);
      const adjustment =
        dto.adjustment !== undefined ? Number(dto.adjustment) : Number(bill.adjustment || 0);
      const totalAmount = currentSubtotal - discount + adjustment;

      updateData = {
        ...updateData,
        discount: discount || 0,
        adjustment: adjustment || 0,
        totalAmount,
      };
    }

    const updatedBill = await this.prisma.bill.update({
      where: { id },
      data: updateData,
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        order: {
          select: {
            id: true,
            orderNumber: true,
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

    return this.mapToResponseDto(updatedBill);
  }

  /**
   * Update bill status
   */
  async updateStatus(id: string, status: BillStatus): Promise<BillResponseDto> {
    const bill = await this.prisma.bill.findUnique({
      where: { id },
    });

    if (!bill) {
      throw new NotFoundException(`Bill with ID "${id}" not found`);
    }

    const updatedBill = await this.prisma.bill.update({
      where: { id },
      data: { status },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        order: {
          select: {
            id: true,
            orderNumber: true,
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

    return this.mapToResponseDto(updatedBill);
  }

  /**
   * Delete a bill
   */
  async remove(id: string): Promise<void> {
    const bill = await this.prisma.bill.findUnique({
      where: { id },
    });

    if (!bill) {
      throw new NotFoundException(`Bill with ID "${id}" not found`);
    }

    await this.prisma.bill.delete({
      where: { id },
    });
  }

  /**
   * Map Prisma Bill to Response DTO
   */
  private mapToResponseDto(bill: any): BillResponseDto {
    return {
      id: bill.id,
      billNumber: bill.billNumber,
      supplierId: bill.supplierId,
      supplierName: bill.supplier?.displayName || bill.supplier?.companyName || 'Unknown',
      orderId: bill.orderId || undefined,
      orderNumber: bill.order?.orderNumber || undefined,
      locationId: (bill as any).locationId || undefined,
      locationName: (bill as any).location?.name || undefined,
      status: bill.status,
      billDate: bill.billDate,
      dueDate: bill.dueDate || undefined,
      paymentTerms: bill.paymentTerms || undefined,
      subject: bill.subject || undefined,
      taxExclusive: bill.taxExclusive,
      subtotal: Number(bill.subtotal),
      discount: bill.discount ? Number(bill.discount) : undefined,
      adjustment: bill.adjustment ? Number(bill.adjustment) : undefined,
      totalAmount: Number(bill.totalAmount),
      paidAmount: Number(bill.paidAmount),
      notes: bill.notes || undefined,
      customerNotes: bill.customerNotes || undefined,
      termsConditions: bill.termsConditions || undefined,
      items: bill.items.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product?.name || 'Unknown',
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        discount: item.discount ? Number(item.discount) : undefined,
        taxRate: item.taxRate ? Number(item.taxRate) : undefined,
        amount: Number(item.amount),
        description: item.description || undefined,
      })),
      createdAt: bill.createdAt,
      updatedAt: bill.updatedAt,
    };
  }
}
