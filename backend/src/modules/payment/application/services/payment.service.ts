import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreatePaymentDto } from '../../presentation/dtos/payment/create-payment.dto';
import { UpdatePaymentDto } from '../../presentation/dtos/payment/update-payment.dto';
import { PaymentQueryDto } from '../../presentation/dtos/payment/payment-query.dto';
import {
  PaymentResponseDto,
  PaymentListResponseDto,
} from '../../presentation/dtos/payment/payment-response.dto';
import { Prisma, PaymentMethod, BillStatus } from '@prisma/client';

@Injectable()
export class PaymentService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate unique payment number
   */
  private async generatePaymentNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const prefix = 'PAY';

    // Get the last payment number for this month
    const lastPayment = await this.prisma.payment.findFirst({
      where: {
        paymentNumber: {
          startsWith: `${prefix}-${year}${month}`,
        },
      },
      orderBy: {
        paymentNumber: 'desc',
      },
    });

    let sequence = 1;
    if (lastPayment) {
      const lastSequence = parseInt(lastPayment.paymentNumber.split('-')[2] || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}-${year}${month}-${String(sequence).padStart(4, '0')}`;
  }

  /**
   * Update bill status and paid amount based on payments
   */
  private async updateBillPaymentStatus(billId: string): Promise<void> {
    const bill = await this.prisma.bill.findUnique({
      where: { id: billId },
      select: { id: true, totalAmount: true, paidAmount: true },
    });

    if (!bill) {
      return;
    }

    // Calculate total payments for this bill
    const totalPayments = await this.prisma.payment.aggregate({
      where: { billId },
      _sum: { amount: true },
    });

    const totalPaid = Number(totalPayments._sum.amount || 0);
    const totalAmount = Number(bill.totalAmount);
    const balance = totalAmount - totalPaid;

    // Determine new status
    let newStatus: BillStatus;
    if (totalPaid === 0) {
      newStatus = BillStatus.UNPAID;
    } else if (balance <= 0) {
      newStatus = BillStatus.PAID;
    } else {
      newStatus = BillStatus.PARTIALLY_PAID;
    }

    // Update bill
    await this.prisma.bill.update({
      where: { id: billId },
      data: {
        paidAmount: totalPaid,
        status: newStatus,
      },
    });
  }

  /**
   * Create a new payment
   */
  async create(dto: CreatePaymentDto, userId: string): Promise<PaymentResponseDto> {
    // Validate bill exists
    const bill = await this.prisma.bill.findUnique({
      where: { id: dto.billId },
      include: {
        supplier: {
          select: {
            id: true,
            displayName: true,
          },
        },
      },
    });

    if (!bill) {
      throw new NotFoundException(`Bill with ID "${dto.billId}" not found`);
    }

    // Validate bill status (can't pay cancelled bills)
    if (bill.status === BillStatus.CANCELLED) {
      throw new BadRequestException('Cannot make payment on a cancelled bill');
    }

    // Calculate current balance
    const totalPayments = await this.prisma.payment.aggregate({
      where: { billId: dto.billId },
      _sum: { amount: true },
    });

    const totalPaid = Number(totalPayments._sum.amount || 0);
    const totalAmount = Number(bill.totalAmount);
    const balance = totalAmount - totalPaid;

    // Validate payment amount
    if (dto.amount > balance) {
      throw new BadRequestException(
        `Payment amount (${dto.amount}) exceeds bill balance (${balance}). Remaining balance: ${balance}`,
      );
    }

    if (dto.amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than 0');
    }

    // Generate payment number
    const paymentNumber = await this.generatePaymentNumber();

    // Create payment
    const payment = await this.prisma.payment.create({
      data: {
        paymentNumber,
        billId: dto.billId,
        amount: dto.amount,
        paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : new Date(),
        paymentMethod: dto.paymentMethod,
        referenceNumber: dto.referenceNumber,
        notes: dto.notes,
        createdById: userId,
      },
      include: {
        bill: {
          select: {
            id: true,
            billNumber: true,
            totalAmount: true,
            paidAmount: true,
            status: true,
            supplier: {
              select: {
                id: true,
                displayName: true,
              },
            },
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
      },
    });

    // Update bill payment status
    await this.updateBillPaymentStatus(dto.billId);

    return this.mapToResponseDto(payment);
  }

  /**
   * Get all payments with pagination and filtering
   */
  async findAll(query: PaymentQueryDto): Promise<PaymentListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PaymentWhereInput = {};

    if (query.search) {
      where.OR = [
        { paymentNumber: { contains: query.search, mode: 'insensitive' } },
        {
          referenceNumber: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
        {
          bill: {
            billNumber: { contains: query.search, mode: 'insensitive' },
          },
        },
      ];
    }

    if (query.paymentMethod) {
      where.paymentMethod = query.paymentMethod;
    }

    if (query.billId) {
      where.billId = query.billId;
    }

    if (query.paymentDateFrom || query.paymentDateTo) {
      where.paymentDate = {};
      if (query.paymentDateFrom) {
        where.paymentDate.gte = new Date(query.paymentDateFrom);
      }
      if (query.paymentDateTo) {
        where.paymentDate.lte = new Date(query.paymentDateTo);
      }
    }

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [query.sortBy || 'paymentDate']: query.sortOrder || 'desc',
        },
        include: {
          bill: {
            select: {
              id: true,
              billNumber: true,
              totalAmount: true,
              paidAmount: true,
              status: true,
              supplier: {
                select: {
                  id: true,
                  displayName: true,
                },
              },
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
        },
      }),
      this.prisma.payment.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: payments.map((payment) => this.mapToResponseDto(payment)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get a single payment by ID
   */
  async findOne(id: string): Promise<PaymentResponseDto> {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        bill: {
          select: {
            id: true,
            billNumber: true,
            totalAmount: true,
            paidAmount: true,
            status: true,
            supplier: {
              select: {
                id: true,
                displayName: true,
              },
            },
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
      },
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID "${id}" not found`);
    }

    return this.mapToResponseDto(payment);
  }

  /**
   * Update payment
   */
  async update(id: string, dto: UpdatePaymentDto, userId?: string): Promise<PaymentResponseDto> {
    const existingPayment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        bill: {
          select: {
            id: true,
            totalAmount: true,
            paidAmount: true,
          },
        },
      },
    });

    if (!existingPayment) {
      throw new NotFoundException(`Payment with ID "${id}" not found`);
    }

    const updateData: Prisma.PaymentUpdateInput = {};

    if (dto.amount !== undefined) {
      // Recalculate if amount changes
      const totalPayments = await this.prisma.payment.aggregate({
        where: {
          billId: existingPayment.billId,
          id: { not: id }, // Exclude current payment
        },
        _sum: { amount: true },
      });

      const otherPayments = Number(totalPayments._sum.amount || 0);
      const totalAmount = Number(existingPayment.bill.totalAmount);
      const balance = totalAmount - otherPayments;

      if (dto.amount > balance) {
        throw new BadRequestException(
          `Updated payment amount (${dto.amount}) exceeds bill balance (${balance})`,
        );
      }

      updateData.amount = dto.amount;
    }

    if (dto.paymentDate !== undefined) {
      updateData.paymentDate = new Date(dto.paymentDate);
    }

    if (dto.paymentMethod !== undefined) {
      updateData.paymentMethod = dto.paymentMethod;
    }

    if (dto.referenceNumber !== undefined) {
      updateData.referenceNumber = dto.referenceNumber;
    }

    if (dto.notes !== undefined) {
      updateData.notes = dto.notes;
    }

    const payment = await this.prisma.payment.update({
      where: { id },
      data: updateData,
      include: {
        bill: {
          select: {
            id: true,
            billNumber: true,
            totalAmount: true,
            paidAmount: true,
            status: true,
            supplier: {
              select: {
                id: true,
                displayName: true,
              },
            },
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
      },
    });

    // Update bill payment status
    await this.updateBillPaymentStatus(payment.billId);

    return this.mapToResponseDto(payment);
  }

  /**
   * Delete payment
   */
  async remove(id: string, userId: string): Promise<void> {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      select: { id: true, billId: true },
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID "${id}" not found`);
    }

    // Delete payment
    await this.prisma.payment.delete({
      where: { id },
    });

    // Update bill payment status
    await this.updateBillPaymentStatus(payment.billId);
  }

  /**
   * Map Prisma model to response DTO
   */
  private mapToResponseDto(payment: any): PaymentResponseDto {
    return {
      id: payment.id,
      paymentNumber: payment.paymentNumber,
      billId: payment.billId,
      bill: payment.bill || null,
      amount: Number(payment.amount),
      paymentDate: payment.paymentDate,
      paymentMethod: payment.paymentMethod,
      referenceNumber: payment.referenceNumber,
      notes: payment.notes,
      createdById: payment.createdById,
      createdBy: payment.createdBy || null,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
  }
}
