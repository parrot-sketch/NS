import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { IEtimsApiClient } from '../../infrastructure/interfaces/etims-api-client.interface';
import { EtimsApiClientFactory } from '../../infrastructure/factories/etims-api-client.factory';
import { EtimsInvoicePayload, EtimsResponse } from '../../domain/value-objects';
import { EtimsStatus } from '../../domain/entities/etims-status.enum';
import { EtimsAction } from '../../domain/entities/etims-action.enum';
import { EtimsAuditStatus } from '../../domain/entities/etims-audit-status.enum';

/**
 * ETIMS Service
 * Handles all ETIMS-related business logic including invoice submission,
 * status tracking, retries, and audit logging
 */
@Injectable()
export class EtimsService {
  private readonly logger = new Logger(EtimsService.name);
  private readonly apiClient: IEtimsApiClient;
  private readonly config: {
    enabled: boolean;
    maxRetryCount: number;
    retryDelay: number;
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly apiClientFactory: EtimsApiClientFactory,
    private readonly configService: ConfigService,
  ) {
    const etimsConfig = this.configService.get('etims');
    this.config = {
      enabled: etimsConfig.enabled,
      maxRetryCount: etimsConfig.maxRetryCount,
      retryDelay: etimsConfig.retryDelay,
    };
    this.apiClient = this.apiClientFactory.create();
  }

  /**
   * Submit an invoice to ETIMS
   */
  async submitInvoice(invoiceId: string, force = false): Promise<EtimsResponse> {
    const startTime = Date.now();

    // Check if ETIMS is enabled
    if (!this.config.enabled) {
      this.logger.warn('ETIMS is disabled, skipping invoice submission', { invoiceId });
      throw new ServiceUnavailableException('ETIMS integration is currently disabled');
    }

    // Get invoice with all related data
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        customer: {
          select: {
            id: true,
            displayName: true,
            companyName: true,
            email: true,
            phone: true,
            mobilePhone: true,
            companyId: true, // Tax ID / KRA PIN
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true,
                unitPrice: true,
              },
            },
          },
        },
        payments: {
          select: {
            paymentMethod: true,
          },
          take: 1,
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID "${invoiceId}" not found`);
    }

    // Check if already submitted (unless force)
    if (!force && invoice.etimsStatus === EtimsStatus.VALIDATED) {
      throw new BadRequestException(
        `Invoice ${invoice.invoiceNumber} has already been validated by ETIMS`,
      );
    }

    // Check retry limit
    if (invoice.etimsRetryCount >= this.config.maxRetryCount) {
      throw new BadRequestException(
        `Invoice ${invoice.invoiceNumber} has exceeded maximum retry attempts (${this.config.maxRetryCount})`,
      );
    }

    try {
      // Transform invoice to ETIMS payload
      const payload = this.transformInvoiceToPayload(invoice);

      // Validate payload before submission
      const validation = await this.apiClient.validateInvoice(payload);
      if (!validation.valid) {
        const errorMessage = validation.errors?.join(', ') || 'Validation failed';
        await this.logAudit(
          invoiceId,
          EtimsAction.VALIDATE,
          EtimsAuditStatus.FAILED,
          payload,
          null,
          errorMessage,
        );
        throw new BadRequestException(`Invoice validation failed: ${errorMessage}`);
      }

      // Update invoice status to SUBMITTED
      await this.updateInvoiceStatus(invoiceId, EtimsStatus.SUBMITTED);

      // Submit to ETIMS
      const response = await this.apiClient.submitInvoice(payload);

      const duration = Date.now() - startTime;

      // Log audit
      await this.logAudit(
        invoiceId,
        force ? EtimsAction.RETRY : EtimsAction.SUBMIT,
        response.success ? EtimsAuditStatus.SUCCESS : EtimsAuditStatus.FAILED,
        payload,
        response,
        response.errors?.[0]?.message,
      );

      // Update invoice with ETIMS response
      if (response.success) {
        await this.updateInvoiceWithResponse(invoiceId, response);
        this.logger.log('Invoice submitted successfully to ETIMS', {
          invoiceId,
          invoiceNumber: invoice.invoiceNumber,
          etimsInvoiceId: response.etimsInvoiceId,
        });
      } else {
        await this.handleSubmissionFailure(invoiceId, response);
      }

      return response;
    } catch (error) {
      const duration = Date.now() - startTime;

      // Log error
      await this.logAudit(
        invoiceId,
        EtimsAction.SUBMIT,
        EtimsAuditStatus.FAILED,
        null,
        { error: error instanceof Error ? error.message : 'Unknown error' },
        error instanceof Error ? error.message : 'Unknown error',
      );

      // Update invoice status
      await this.updateInvoiceStatus(invoiceId, EtimsStatus.FAILED, error.message);

      this.logger.error('Failed to submit invoice to ETIMS', {
        invoiceId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  }

  /**
   * Retry failed invoice submission
   */
  async retrySubmission(invoiceId: string): Promise<EtimsResponse> {
    return this.submitInvoice(invoiceId, true);
  }

  /**
   * Get ETIMS status for an invoice
   */
  async getInvoiceStatus(invoiceId: string): Promise<{
    invoiceId: string;
    invoiceNumber: string;
    etimsStatus: string | null;
    etimsInvoiceId: string | null;
    etimsQrCode: string | null;
    etimsSubmittedAt: Date | null;
    etimsValidatedAt: Date | null;
    etimsErrorMessage: string | null;
    etimsRetryCount: number;
  }> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: {
        id: true,
        invoiceNumber: true,
        etimsStatus: true,
        etimsInvoiceId: true,
        etimsQrCode: true,
        etimsSubmittedAt: true,
        etimsValidatedAt: true,
        etimsErrorMessage: true,
        etimsRetryCount: true,
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID "${invoiceId}" not found`);
    }

    // If invoice has ETIMS ID, check status with ETIMS API
    if (invoice.etimsInvoiceId && invoice.etimsStatus !== EtimsStatus.VALIDATED) {
      try {
        const response = await this.apiClient.getInvoiceStatus(invoice.etimsInvoiceId);
        if (response.success && response.validatedAt) {
          await this.updateInvoiceWithResponse(invoiceId, response);
        }
      } catch (error) {
        this.logger.warn('Failed to check invoice status with ETIMS', {
          invoiceId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Return updated status
    const updated = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: {
        id: true,
        invoiceNumber: true,
        etimsStatus: true,
        etimsInvoiceId: true,
        etimsQrCode: true,
        etimsSubmittedAt: true,
        etimsValidatedAt: true,
        etimsErrorMessage: true,
        etimsRetryCount: true,
      },
    });

    return {
      invoiceId: updated!.id,
      invoiceNumber: updated!.invoiceNumber,
      etimsStatus: updated!.etimsStatus,
      etimsInvoiceId: updated!.etimsInvoiceId,
      etimsQrCode: updated!.etimsQrCode,
      etimsSubmittedAt: updated!.etimsSubmittedAt,
      etimsValidatedAt: updated!.etimsValidatedAt,
      etimsErrorMessage: updated!.etimsErrorMessage,
      etimsRetryCount: updated!.etimsRetryCount,
    };
  }

  /**
   * Get audit logs for an invoice
   */
  async getAuditLogs(invoiceId: string): Promise<any[]> {
    const logs = await this.prisma.etimsAuditLog.findMany({
      where: { invoiceId },
      orderBy: { createdAt: 'desc' },
    });

    return logs.map((log) => ({
      id: log.id,
      invoiceId: log.invoiceId,
      action: log.action,
      status: log.status,
      requestPayload: log.requestPayload,
      response: log.response,
      errorMessage: log.errorMessage,
      createdAt: log.createdAt,
    }));
  }

  /**
   * Transform invoice data to ETIMS payload format
   */
  private transformInvoiceToPayload(invoice: any): EtimsInvoicePayload {
    const customer = invoice.customer;

    return {
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.invoiceDate.toISOString().split('T')[0],
      customer: {
        name: customer.companyName || customer.displayName,
        taxId: customer.companyId || undefined, // companyId is the tax ID field
        email: customer.email || undefined,
        phone: customer.phone || customer.mobilePhone || undefined,
      },
      items: invoice.items.map((item: any) => {
        const product = item.product;
        const unitPrice = Number(item.unitPrice);
        const quantity = item.quantity;
        const discount = Number(item.discount || 0);
        const taxRate = Number(item.taxRate || 0);
        const subtotal = unitPrice * quantity - discount;
        const taxAmount = subtotal * (taxRate / 100);
        const totalAmount = subtotal + taxAmount;

        return {
          productCode: product.sku,
          description: item.description || product.name,
          quantity,
          unitPrice,
          taxRate,
          totalAmount,
        };
      }),
      subtotal: Number(invoice.subtotal),
      taxAmount: this.calculateTaxAmount(invoice),
      totalAmount: Number(invoice.totalAmount),
      paymentMethod: this.determinePaymentMethod(invoice),
      referenceNumber: invoice.referenceNumber || undefined,
    };
  }

  /**
   * Calculate total tax amount from invoice items
   */
  private calculateTaxAmount(invoice: any): number {
    return invoice.items.reduce((sum: number, item: any) => {
      const unitPrice = Number(item.unitPrice);
      const quantity = item.quantity;
      const discount = Number(item.discount || 0);
      const taxRate = Number(item.taxRate || 0);
      const subtotal = unitPrice * quantity - discount;
      return sum + subtotal * (taxRate / 100);
    }, 0);
  }

  /**
   * Determine payment method from invoice
   */
  private determinePaymentMethod(invoice: any): string {
    // Default to CASH if no payments exist or payments not loaded
    if (!invoice.payments || invoice.payments.length === 0) {
      return 'CASH';
    }

    // Use the first payment method
    const firstPayment = invoice.payments[0];
    return firstPayment.paymentMethod || 'CASH';
  }

  /**
   * Update invoice with ETIMS response data
   */
  private async updateInvoiceWithResponse(
    invoiceId: string,
    response: EtimsResponse,
  ): Promise<void> {
    const updateData: any = {
      etimsInvoiceId: response.etimsInvoiceId || undefined,
      etimsQrCode: response.qrCode || undefined,
      etimsStatus: EtimsStatus.VALIDATED,
      etimsValidatedAt: response.validatedAt ? new Date(response.validatedAt) : undefined,
      etimsErrorMessage: null,
    };

    if (response.submittedAt && !response.validatedAt) {
      updateData.etimsSubmittedAt = new Date(response.submittedAt);
      updateData.etimsStatus = EtimsStatus.SUBMITTED;
    }

    await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: updateData,
    });
  }

  /**
   * Handle submission failure
   */
  private async handleSubmissionFailure(
    invoiceId: string,
    response: EtimsResponse,
  ): Promise<void> {
    const errorMessage = response.errors?.[0]?.message || 'Submission failed';
    const errorCode = response.errors?.[0]?.code;

    await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        etimsStatus: EtimsStatus.FAILED,
        etimsErrorMessage: errorMessage,
        etimsRetryCount: {
          increment: 1,
        },
      },
    });

    this.logger.warn('Invoice submission failed', {
      invoiceId,
      errorMessage,
    });
  }

  /**
   * Update invoice ETIMS status
   */
  private async updateInvoiceStatus(
    invoiceId: string,
    status: EtimsStatus,
    errorMessage?: string,
  ): Promise<void> {
    const updateData: any = {
      etimsStatus: status,
    };

    if (status === EtimsStatus.SUBMITTED) {
      updateData.etimsSubmittedAt = new Date();
    }

    if (errorMessage) {
      updateData.etimsErrorMessage = errorMessage;
    }

    await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: updateData,
    });
  }

  /**
   * Log audit entry
   */
  private async logAudit(
    invoiceId: string,
    action: EtimsAction,
    status: EtimsAuditStatus,
    requestPayload: any,
    response: any,
    errorMessage?: string | null,
  ): Promise<void> {
    try {
      await this.prisma.etimsAuditLog.create({
        data: {
          invoiceId,
          action,
          status,
          requestPayload: requestPayload ? JSON.parse(JSON.stringify(requestPayload)) : null,
          response: response ? JSON.parse(JSON.stringify(response)) : null,
          errorMessage: errorMessage || null,
        },
      });
    } catch (error) {
      this.logger.error('Failed to log ETIMS audit entry', {
        invoiceId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}

