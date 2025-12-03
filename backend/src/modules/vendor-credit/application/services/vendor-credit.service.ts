import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, VendorCreditStatus, VendorCreditType } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateVendorCreditDto } from '../../presentation/dtos/vendor-credit/create-vendor-credit.dto';
import {
  VendorCreditListResponseDto,
  VendorCreditResponseDto,
} from '../../presentation/dtos/vendor-credit/vendor-credit-response.dto';
import { VendorCreditQueryDto } from '../../presentation/dtos/vendor-credit/vendor-credit-query.dto';
import { ApplyVendorCreditDto } from '../../presentation/dtos/vendor-credit/apply-vendor-credit.dto';

@Injectable()
export class VendorCreditService {
  constructor(private readonly prisma: PrismaService) {}

  private async generateCreditNumber(): Promise<string> {
    const prefix = 'VC';
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');

    const startOfMonth = new Date(year, now.getMonth(), 1);
    const count = await this.prisma.vendorCredit.count({
      where: {
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `${prefix}-${year}${month}-${sequence}`;
  }

  async create(dto: CreateVendorCreditDto, userId: string): Promise<VendorCreditResponseDto> {
    // Validate supplier exists
    const supplier = await this.prisma.supplier.findUnique({
      where: { id: dto.supplierId },
    });
    if (!supplier) {
      throw new NotFoundException(`Supplier with ID "${dto.supplierId}" not found`);
    }

    // Validate bill if provided
    if (dto.billId) {
      const bill = await this.prisma.bill.findUnique({
        where: { id: dto.billId },
      });
      if (!bill) {
        throw new NotFoundException(`Bill with ID "${dto.billId}" not found`);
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

    // Basic validation: items
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Vendor credit must have at least one item');
    }

    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, sku: true, unitPrice: true },
    });

    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missing = productIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Products not found: ${missing.join(', ')}`);
    }

    // Calculate line amounts & totals (no tax logic yet)
    const items = dto.items.map((line) => {
      const product = products.find((p) => p.id === line.productId);
      if (!product) {
        throw new BadRequestException(`Product ${line.productId} not found`);
      }

      const unitPrice = Number(line.unitPrice);
      const quantity = line.quantity;
      const amount = unitPrice * quantity;

      return {
        productId: line.productId,
        quantity,
        unitPrice,
        amount,
        locationId: line.locationId || dto.locationId || null,
        orderItemId: line.orderItemId || null,
        receiveItemId: line.receiveItemId || null,
        reason: line.reason || null,
      };
    });

    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);

    const taxAmount = 0;
    const totalAmount = subtotal + taxAmount;

    // Use provided credit number or generate one
    const creditNumber = dto.creditNumber || (await this.generateCreditNumber());

    // Create vendor credit (DRAFT by default)
    const vendorCredit = await this.prisma.vendorCredit.create({
      data: {
        creditNumber,
        supplierId: dto.supplierId,
        billId: dto.billId || null,
        orderId: dto.orderId || null,
        locationId: dto.locationId || null,
        type: dto.type || VendorCreditType.INVENTORY_RETURN,
        status: VendorCreditStatus.DRAFT,
        creditDate: dto.creditDate ? new Date(dto.creditDate) : new Date(),
        reason: dto.reason || null,
        subtotal,
        taxAmount,
        totalAmount,
        appliedAmount: 0,
        notes: dto.notes || null,
        createdById: userId,
        items: {
          create: items,
        },
      },
      include: {
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
          },
        },
        bill: {
          select: {
            id: true,
            billNumber: true,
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

    return this.mapToResponseDto(vendorCredit);
  }

  async findAll(query: VendorCreditQueryDto): Promise<VendorCreditListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.VendorCreditWhereInput = {};

    if (query.search) {
      where.OR = [
        { creditNumber: { contains: query.search, mode: 'insensitive' } },
        {
          supplier: {
            displayName: { contains: query.search, mode: 'insensitive' },
          },
        },
        {
          supplier: {
            companyName: { contains: query.search, mode: 'insensitive' },
          },
        },
      ];
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.supplierId) {
      where.supplierId = query.supplierId;
    }

    if (query.billId) {
      where.billId = query.billId;
    }

    if (query.orderId) {
      where.orderId = query.orderId;
    }

    if (query.locationId) {
      where.locationId = query.locationId;
    }

    if (query.creditDateFrom || query.creditDateTo) {
      where.creditDate = {};
      if (query.creditDateFrom) {
        where.creditDate.gte = new Date(query.creditDateFrom);
      }
      if (query.creditDateTo) {
        where.creditDate.lte = new Date(query.creditDateTo);
      }
    }

    const [credits, total] = await Promise.all([
      this.prisma.vendorCredit.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [query.sortBy || 'creditDate']: query.sortOrder || 'desc',
        },
        include: {
          supplier: {
            select: {
              id: true,
              displayName: true,
              companyName: true,
            },
          },
          bill: {
            select: {
              id: true,
              billNumber: true,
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
      this.prisma.vendorCredit.count({ where }),
    ]);

    return {
      items: credits.map((vc) => this.mapToResponseDto(vc)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<VendorCreditResponseDto> {
    const credit = await this.prisma.vendorCredit.findUnique({
      where: { id },
      include: {
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
          },
        },
        bill: {
          select: {
            id: true,
            billNumber: true,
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

    if (!credit) {
      throw new NotFoundException(`Vendor credit with ID "${id}" not found`);
    }

    return this.mapToResponseDto(credit);
  }

  async approve(id: string): Promise<VendorCreditResponseDto> {
    const credit = await this.prisma.vendorCredit.findUnique({
      where: { id },
      include: {
        supplier: true,
        bill: true,
        order: true,
        location: true,
        createdBy: true,
        items: {
          include: {
            product: true,
            location: true,
          },
        },
      },
    });

    if (!credit) {
      throw new NotFoundException(`Vendor credit with ID "${id}" not found`);
    }

    if (credit.status !== VendorCreditStatus.DRAFT) {
      throw new BadRequestException(
        `Only DRAFT vendor credits can be approved (current status: ${credit.status})`,
      );
    }

    // For now, approval is a pure status change with no inventory/AP side-effects.
    // Inventory adjustments and AP application will be added in a later step.
    const updated = await this.prisma.vendorCredit.update({
      where: { id },
      data: {
        status: VendorCreditStatus.APPROVED,
      },
      include: {
        supplier: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
          },
        },
        bill: {
          select: {
            id: true,
            billNumber: true,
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

    return this.mapToResponseDto(updated);
  }

  async applyToBill(id: string, dto: ApplyVendorCreditDto): Promise<VendorCreditResponseDto> {
    const credit = await this.prisma.vendorCredit.findUnique({
      where: { id },
    });

    if (!credit) {
      throw new NotFoundException(`Vendor credit with ID "${id}" not found`);
    }

    if (
      credit.status !== VendorCreditStatus.APPROVED &&
      credit.status !== VendorCreditStatus.PARTIALLY_APPLIED
    ) {
      throw new BadRequestException(
        `Only APPROVED or PARTIALLY_APPLIED credits can be applied (current status: ${credit.status})`,
      );
    }

    const bill = await this.prisma.bill.findUnique({
      where: { id: dto.billId },
    });

    if (!bill) {
      throw new NotFoundException(`Bill with ID "${dto.billId}" not found`);
    }

    if (bill.supplierId !== credit.supplierId) {
      throw new BadRequestException('Vendor credit and bill must belong to the same supplier');
    }

    const remainingCredit = Number(credit.totalAmount) - Number(credit.appliedAmount);
    if (dto.amount > remainingCredit) {
      throw new BadRequestException(
        `Cannot apply more than remaining credit. Remaining: ${remainingCredit.toFixed(2)}`,
      );
    }

    const billOutstanding =
      Number(bill.totalAmount) - Number(bill.paidAmount);
    if (dto.amount > billOutstanding) {
      throw new BadRequestException(
        `Cannot apply more than bill outstanding amount. Outstanding: ${billOutstanding.toFixed(
          2,
        )}`,
      );
    }

    // Apply credit to bill by increasing its paidAmount by the credit amount.
    // In the future we can track explicit application records.
    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedCredit = await tx.vendorCredit.update({
        where: { id },
        data: {
          appliedAmount: new Prisma.Decimal(credit.appliedAmount).plus(dto.amount),
          status:
            dto.amount === remainingCredit
              ? VendorCreditStatus.FULLY_APPLIED
              : VendorCreditStatus.PARTIALLY_APPLIED,
          billId: credit.billId ?? dto.billId,
        },
      });

      await tx.bill.update({
        where: { id: dto.billId },
        data: {
          paidAmount: new Prisma.Decimal(bill.paidAmount).plus(dto.amount),
        },
      });

      return tx.vendorCredit.findUnique({
        where: { id: updatedCredit.id },
        include: {
          supplier: {
            select: {
              id: true,
              displayName: true,
              companyName: true,
            },
          },
          bill: {
            select: {
              id: true,
              billNumber: true,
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
    });

    if (!updated) {
      throw new NotFoundException(`Vendor credit with ID "${id}" not found after update`);
    }

    return this.mapToResponseDto(updated);
  }

  private mapToResponseDto(credit: any): VendorCreditResponseDto {
    return {
      id: credit.id,
      creditNumber: credit.creditNumber,
      supplierId: credit.supplierId,
      supplierName:
        credit.supplier?.displayName || credit.supplier?.companyName || 'Unknown',
      billId: credit.billId || undefined,
      billNumber: credit.bill?.billNumber || undefined,
      orderId: credit.orderId || undefined,
      orderNumber: credit.order?.orderNumber || undefined,
      locationId: credit.locationId || undefined,
      locationName: credit.location?.name || undefined,
      type: credit.type,
      status: credit.status,
      creditDate: credit.creditDate,
      reason: credit.reason || undefined,
      subtotal: Number(credit.subtotal),
      taxAmount: credit.taxAmount ? Number(credit.taxAmount) : undefined,
      totalAmount: Number(credit.totalAmount),
      appliedAmount: Number(credit.appliedAmount),
      notes: credit.notes || undefined,
      createdById: credit.createdById,
      createdByName: credit.createdBy
        ? `${credit.createdBy.firstName} ${credit.createdBy.lastName}`
        : undefined,
      createdAt: credit.createdAt,
      updatedAt: credit.updatedAt,
      items: credit.items.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product?.name || 'Unknown',
        locationId: item.locationId || undefined,
        locationName: item.location?.name || undefined,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        amount: Number(item.amount),
        reason: item.reason || undefined,
        createdAt: item.createdAt,
      })),
    };
  }
}


