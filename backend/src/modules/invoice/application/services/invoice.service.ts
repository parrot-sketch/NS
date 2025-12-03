import { BadRequestException, Injectable, Inject, NotFoundException, forwardRef, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateInvoiceDto } from '../../presentation/dtos/invoice/create-invoice.dto';
import { UpdateInvoiceDto } from '../../presentation/dtos/invoice/update-invoice.dto';
import { InvoiceQueryDto } from '../../presentation/dtos/invoice/invoice-query.dto';
import {
  InvoiceResponseDto,
  InvoiceListResponseDto,
  InvoiceItemResponseDto,
} from '../../presentation/dtos/invoice/invoice-response.dto';
import { InvoicePaymentResponseDto } from '../../presentation/dtos/invoice-payment/invoice-payment-response.dto';
import { Prisma, InvoiceStatus } from '@prisma/client';
import { EtimsService } from '../../../etims/application/services/etims.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => EtimsService))
    private readonly etimsService?: EtimsService,
    private readonly configService?: ConfigService,
  ) {}

  /**
   * Generate unique invoice number
   */
  private async generateInvoiceNumber(): Promise<string> {
    const prefix = 'INV';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of invoices this month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const count = await this.prisma.invoice.count({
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
   * Create an invoice from a sales order (helper method)
   * Auto-populates invoice data from sales order
   */
  async createFromSalesOrder(
    salesOrderId: string,
    dto?: Partial<CreateInvoiceDto>,
    userId?: string,
  ): Promise<InvoiceResponseDto> {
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

    // Check if invoice already exists for this sales order
    const existingInvoice = await this.prisma.invoice.findFirst({
      where: { salesOrderId },
    });

    if (existingInvoice) {
      throw new BadRequestException(
        `Invoice already exists for sales order ${salesOrder.orderNumber}`,
      );
    }

    // Auto-populate invoice from sales order
    const invoiceDto: CreateInvoiceDto = {
      customerId: salesOrder.customerId,
      salesOrderId: salesOrder.id,
      locationId: salesOrder.fulfillmentLocationId || dto?.locationId,
      invoiceDate: dto?.invoiceDate || new Date().toISOString().split('T')[0],
      dueDate: dto?.dueDate,
      referenceNumber: dto?.referenceNumber || salesOrder.referenceNumber || undefined,
      paymentTerms: dto?.paymentTerms || salesOrder.paymentTerms || undefined,
      salesperson: dto?.salesperson || salesOrder.salesperson || undefined,
      subject: dto?.subject,
      taxExclusive: dto?.taxExclusive || false,
      items: salesOrder.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        discount: item.discount ? Number(item.discount) : undefined,
        taxRate: item.taxRate ? Number(item.taxRate) : undefined,
        description: item.description || undefined,
      })),
      discount: salesOrder.discount ? Number(salesOrder.discount) : undefined,
      shippingCharges: salesOrder.shippingCharges ? Number(salesOrder.shippingCharges) : undefined,
      adjustment: salesOrder.adjustment ? Number(salesOrder.adjustment) : undefined,
      customerNotes: dto?.customerNotes || salesOrder.customerNotes || undefined,
      termsConditions: dto?.termsConditions || salesOrder.termsConditions || undefined,
      notes: dto?.notes || salesOrder.notes || undefined,
      // Override with any provided values
      ...dto,
    };

    return this.create(invoiceDto, userId);
  }

  /**
   * Create a new invoice
   */
  async create(dto: CreateInvoiceDto, userId?: string): Promise<InvoiceResponseDto> {
    // Validate customer exists
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID "${dto.customerId}" not found`);
    }

    // Validate sales order if provided
    if (dto.salesOrderId) {
      const salesOrder = await this.prisma.salesOrder.findUnique({
        where: { id: dto.salesOrderId },
      });
      if (!salesOrder) {
        throw new NotFoundException(`Sales order with ID "${dto.salesOrderId}" not found`);
      }
    }

    // Validate items
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Invoice must have at least one item');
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
    const shippingCharges = dto.shippingCharges ? Number(dto.shippingCharges) : 0;
    const adjustment = dto.adjustment ? Number(dto.adjustment) : 0;
    const totalAmount = subtotal - discount + shippingCharges + adjustment;

    // Use provided invoice number or generate one
    const invoiceNumber = dto.invoiceNumber || (await this.generateInvoiceNumber());

    // Check if invoice number already exists
    const existingInvoice = await this.prisma.invoice.findUnique({
      where: { invoiceNumber },
    });
    if (existingInvoice) {
      throw new BadRequestException(`Invoice number "${invoiceNumber}" already exists`);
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
        throw new BadRequestException(
          `Cannot create invoice for inactive location: ${location.name}`,
        );
      }
    }

    // Create invoice with items
    const invoice = await this.prisma.invoice.create({
      data: {
        invoiceNumber,
        customerId: dto.customerId,
        salesOrderId: dto.salesOrderId,
        locationId: dto.locationId,
        status: InvoiceStatus.DRAFT,
        invoiceDate: new Date(dto.invoiceDate),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        referenceNumber: dto.referenceNumber,
        paymentTerms: dto.paymentTerms,
        salesperson: dto.salesperson,
        subject: dto.subject,
        taxExclusive: dto.taxExclusive ?? false,
        subtotal,
        discount: discount || 0,
        shippingCharges: shippingCharges || 0,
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
        customer: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        salesOrder: {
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

    // Note: ETIMS submission happens when invoice status changes to SENT (see updateStatus method)
    // We don't submit on creation because invoices start as DRAFT

    return this.mapToResponseDto(invoice);
  }

  /**
   * Get all invoices with pagination and filtering
   */
  async findAll(query: InvoiceQueryDto): Promise<InvoiceListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.InvoiceWhereInput = {};

    // Search filter
    if (query.search) {
      where.OR = [
        { invoiceNumber: { contains: query.search, mode: 'insensitive' } },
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

    // Sales order filter
    if (query.salesOrderId) {
      where.salesOrderId = query.salesOrderId;
    }

    // Location filter
    if (query.locationId) {
      where.locationId = query.locationId;
    }

    // Date range filter
    if (query.invoiceDateFrom || query.invoiceDateTo) {
      where.invoiceDate = {};
      if (query.invoiceDateFrom) {
        where.invoiceDate.gte = new Date(query.invoiceDateFrom);
      }
      if (query.invoiceDateTo) {
        where.invoiceDate.lte = new Date(query.invoiceDateTo);
      }
    }

    // Sort
    const orderBy: Prisma.InvoiceOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy as keyof Prisma.InvoiceOrderByWithRelationInput] =
        query.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    // Build include object, handling case where location_id column might not exist
    const baseInclude: any = {
      customer: {
        select: {
          id: true,
          displayName: true,
          companyName: true,
          email: true,
        },
      },
      salesOrder: {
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

    const [invoices, total] = await Promise.all([
      this.prisma.invoice
        .findMany({
          where,
          skip,
          take: limit,
          orderBy,
          include: baseInclude,
        })
        .catch(async (error: any) => {
          // If location_id column doesn't exist, retry without location include
          if (error?.code === 'P2022' && error?.meta?.column?.includes('location_id')) {
            console.warn('Invoice location_id column not found, retrying without location include');
            return this.prisma.invoice.findMany({
              where,
              skip,
              take: limit,
              orderBy,
              include: baseInclude,
            });
          }
          throw error;
        }),
      this.prisma.invoice.count({ where }),
    ]);

    return {
      items: invoices.map((invoice) => this.mapToResponseDto(invoice)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get invoice by ID
   */
  async findOne(id: string): Promise<InvoiceResponseDto> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        customer: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        salesOrder: {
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

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID "${id}" not found`);
    }

    return this.mapToResponseDto(invoice);
  }

  /**
   * Update invoice
   */
  async update(id: string, dto: UpdateInvoiceDto, userId?: string): Promise<InvoiceResponseDto> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID "${id}" not found`);
    }

    // Prevent updates to paid/cancelled invoices
    if (invoice.status === InvoiceStatus.PAID || invoice.status === InvoiceStatus.CANCELLED) {
      throw new BadRequestException(`Cannot update invoice with status "${invoice.status}"`);
    }

    // Validate customer if provided
    if (dto.customerId) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: dto.customerId },
      });
      if (!customer) {
        throw new NotFoundException(`Customer with ID "${dto.customerId}" not found`);
      }
    }

    // Validate sales order if provided
    if (dto.salesOrderId) {
      const salesOrder = await this.prisma.salesOrder.findUnique({
        where: { id: dto.salesOrderId },
      });
      if (!salesOrder) {
        throw new NotFoundException(`Sales order with ID "${dto.salesOrderId}" not found`);
      }
    }

    // Validate invoice number uniqueness if provided
    if (dto.invoiceNumber && dto.invoiceNumber !== invoice.invoiceNumber) {
      const existingInvoice = await this.prisma.invoice.findUnique({
        where: { invoiceNumber: dto.invoiceNumber },
      });
      if (existingInvoice) {
        throw new BadRequestException(`Invoice number "${dto.invoiceNumber}" already exists`);
      }
    }

    // Recalculate totals if items are updated
    let updateData: Prisma.InvoiceUpdateInput = {
      ...(dto.customerId && { customer: { connect: { id: dto.customerId } } }),
      ...(dto.salesOrderId && { salesOrder: { connect: { id: dto.salesOrderId } } }),
      ...(dto.salesOrderId === null && { salesOrder: { disconnect: true } }),
      ...(dto.invoiceNumber && { invoiceNumber: dto.invoiceNumber }),
      ...(dto.invoiceDate && { invoiceDate: new Date(dto.invoiceDate) }),
      ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
      ...(dto.referenceNumber !== undefined && { referenceNumber: dto.referenceNumber }),
      ...(dto.paymentTerms !== undefined && { paymentTerms: dto.paymentTerms }),
      ...(dto.salesperson !== undefined && { salesperson: dto.salesperson }),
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
      const shippingCharges = dto.shippingCharges ? Number(dto.shippingCharges) : 0;
      const adjustment = dto.adjustment ? Number(dto.adjustment) : 0;
      const totalAmount = subtotal - discount + shippingCharges + adjustment;

      updateData = {
        ...updateData,
        subtotal,
        discount: discount || 0,
        shippingCharges: shippingCharges || 0,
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
    } else if (
      dto.discount !== undefined ||
      dto.shippingCharges !== undefined ||
      dto.adjustment !== undefined
    ) {
      // Recalculate total if only discount/shipping/adjustment changed
      const currentSubtotal = Number(invoice.subtotal);
      const discount =
        dto.discount !== undefined ? Number(dto.discount) : Number(invoice.discount || 0);
      const shippingCharges =
        dto.shippingCharges !== undefined
          ? Number(dto.shippingCharges)
          : Number(invoice.shippingCharges || 0);
      const adjustment =
        dto.adjustment !== undefined ? Number(dto.adjustment) : Number(invoice.adjustment || 0);
      const totalAmount = currentSubtotal - discount + shippingCharges + adjustment;

      updateData = {
        ...updateData,
        discount: discount || 0,
        shippingCharges: shippingCharges || 0,
        adjustment: adjustment || 0,
        totalAmount,
      };
    }

    const updatedInvoice = await this.prisma.invoice.update({
      where: { id },
      data: updateData,
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        customer: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        salesOrder: {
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

    return this.mapToResponseDto(updatedInvoice);
  }

  /**
   * Update invoice status
   */
  async updateStatus(id: string, status: InvoiceStatus): Promise<InvoiceResponseDto> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID "${id}" not found`);
    }

    // Automatically submit to ETIMS when invoice status changes to SENT
    // This is when the invoice is finalized and sent to the customer
    const etimsEnabled = this.configService?.get('etims.enabled') === true;
    const shouldSubmitToEtims = 
      etimsEnabled && 
      this.etimsService && 
      status === InvoiceStatus.SENT && 
      invoice.status !== InvoiceStatus.SENT &&
      !invoice.etimsStatus; // Don't resubmit if already submitted

    if (shouldSubmitToEtims) {
      try {
        // Submit to ETIMS asynchronously (don't block status update)
        this.etimsService.submitInvoice(id).catch((error) => {
          this.logger.warn('Failed to submit invoice to ETIMS automatically', {
            invoiceId: id,
            invoiceNumber: invoice.invoiceNumber,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        });
      } catch (error) {
        // Log but don't fail status update
        this.logger.warn('Error initiating ETIMS submission', {
          invoiceId: id,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const updatedInvoice = await this.prisma.invoice.update({
      where: { id },
      data: { status },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        customer: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
          },
        },
        salesOrder: {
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

    return this.mapToResponseDto(updatedInvoice);
  }

  /**
   * Delete invoice
   */
  async remove(id: string): Promise<void> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID "${id}" not found`);
    }

    // Prevent deletion of paid invoices or invoices with payments
    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Cannot delete a paid invoice');
    }

    const paymentCount = await this.prisma.invoicePayment.count({
      where: { invoiceId: id },
    });

    if (paymentCount > 0) {
      throw new BadRequestException('Cannot delete invoice with existing payments');
    }

    await this.prisma.invoice.delete({
      where: { id },
    });
  }

  /**
   * Generate unique invoice payment number
   */
  private async generateInvoicePaymentNumber(): Promise<string> {
    const prefix = 'INV-PAY';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of invoice payments this month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const count = await this.prisma.invoicePayment.count({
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
   * Update invoice payment status and paid amount based on payments
   */
  private async updateInvoicePaymentStatus(invoiceId: string): Promise<void> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: { id: true, totalAmount: true, paidAmount: true, status: true },
    });

    if (!invoice) {
      return;
    }

    // Calculate total payments for this invoice
    const totalPayments = await this.prisma.invoicePayment.aggregate({
      where: { invoiceId },
      _sum: { amount: true },
    });

    const totalPaid = Number(totalPayments._sum.amount || 0);
    const totalAmount = Number(invoice.totalAmount);
    const balance = totalAmount - totalPaid;

    // Determine new status
    let newStatus: InvoiceStatus;
    if (totalPaid === 0) {
      newStatus = invoice.status === InvoiceStatus.SENT ? InvoiceStatus.SENT : InvoiceStatus.DRAFT;
    } else if (balance <= 0) {
      newStatus = InvoiceStatus.PAID;
    } else {
      newStatus = InvoiceStatus.PARTIALLY_PAID;
    }

    // Update invoice
    await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        paidAmount: totalPaid,
        status: newStatus,
      },
    });
  }

  /**
   * Create an invoice payment
   */
  async createPayment(
    invoiceId: string,
    dto: {
      amount: number;
      paymentDate?: string;
      paymentMethod: string;
      referenceNumber?: string;
      notes?: string;
    },
    userId?: string,
  ): Promise<InvoicePaymentResponseDto> {
    // Validate invoice exists
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: { id: true, totalAmount: true, paidAmount: true, status: true },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID "${invoiceId}" not found`);
    }

    // Validate payment amount
    const balance = Number(invoice.totalAmount) - Number(invoice.paidAmount);
    if (dto.amount > balance) {
      throw new BadRequestException(
        `Payment amount (${dto.amount}) exceeds invoice balance (${balance.toFixed(2)})`,
      );
    }

    if (dto.amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than 0');
    }

    // Generate payment number
    const paymentNumber = await this.generateInvoicePaymentNumber();

    // Create payment
    const payment = await this.prisma.invoicePayment.create({
      data: {
        paymentNumber,
        invoiceId,
        amount: dto.amount,
        paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : new Date(),
        paymentMethod: dto.paymentMethod as any,
        referenceNumber: dto.referenceNumber || null,
        notes: dto.notes || null,
        createdById: userId || '',
      },
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            totalAmount: true,
            paidAmount: true,
            status: true,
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

    // Update invoice payment status
    await this.updateInvoicePaymentStatus(invoiceId);

    return {
      id: payment.id,
      paymentNumber: payment.paymentNumber,
      invoiceId: payment.invoiceId,
      amount: Number(payment.amount),
      paymentDate: payment.paymentDate,
      paymentMethod: payment.paymentMethod,
      referenceNumber: payment.referenceNumber,
      notes: payment.notes,
      createdById: payment.createdById,
      createdBy: payment.createdBy,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
  }

  /**
   * Get all payments for an invoice
   */
  async getInvoicePayments(invoiceId: string): Promise<InvoicePaymentResponseDto[]> {
    const payments = await this.prisma.invoicePayment.findMany({
      where: { invoiceId },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { paymentDate: 'desc' },
    });

    return payments.map((payment) => ({
      id: payment.id,
      paymentNumber: payment.paymentNumber,
      invoiceId: payment.invoiceId,
      amount: Number(payment.amount),
      paymentDate: payment.paymentDate,
      paymentMethod: payment.paymentMethod,
      referenceNumber: payment.referenceNumber,
      notes: payment.notes,
      createdById: payment.createdById,
      createdBy: payment.createdBy,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    }));
  }

  /**
   * Map Prisma Invoice to Response DTO
   */
  private mapToResponseDto(invoice: any): InvoiceResponseDto {
    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      customerId: invoice.customerId,
      customer: invoice.customer || null,
      salesOrderId: invoice.salesOrderId || null,
      salesOrder: invoice.salesOrder || null,
      locationId: (invoice as any).locationId || null,
      locationName: (invoice as any).location?.name || null,
      status: invoice.status,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate || null,
      referenceNumber: invoice.referenceNumber || null,
      paymentTerms: invoice.paymentTerms || null,
      salesperson: invoice.salesperson || null,
      subject: invoice.subject || null,
      taxExclusive: invoice.taxExclusive,
      subtotal: Number(invoice.subtotal),
      discount: invoice.discount ? Number(invoice.discount) : null,
      shippingCharges: invoice.shippingCharges ? Number(invoice.shippingCharges) : null,
      adjustment: invoice.adjustment ? Number(invoice.adjustment) : null,
      totalAmount: Number(invoice.totalAmount),
      paidAmount: Number(invoice.paidAmount),
      notes: invoice.notes || null,
      customerNotes: invoice.customerNotes || null,
      termsConditions: invoice.termsConditions || null,
      items: invoice.items.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        product: item.product || null,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        discount: item.discount ? Number(item.discount) : null,
        taxRate: item.taxRate ? Number(item.taxRate) : null,
        amount: Number(item.amount),
        description: item.description || null,
        createdAt: item.createdAt,
      })),
      // ETIMS Integration Fields
      etimsStatus: invoice.etimsStatus || null,
      etimsInvoiceId: invoice.etimsInvoiceId || null,
      etimsQrCode: invoice.etimsQrCode || null,
      etimsSubmittedAt: invoice.etimsSubmittedAt || null,
      etimsValidatedAt: invoice.etimsValidatedAt || null,
      etimsErrorMessage: invoice.etimsErrorMessage || null,
      etimsRetryCount: invoice.etimsRetryCount || 0,
      createdById: invoice.createdById,
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,
    };
  }
}
