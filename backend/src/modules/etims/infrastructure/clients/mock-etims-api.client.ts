import { Injectable, Logger } from '@nestjs/common';
import { IEtimsApiClient } from '../interfaces/etims-api-client.interface';
import { EtimsInvoicePayload, EtimsResponse } from '../../domain/value-objects';

/**
 * Mock ETIMS API Client
 * Simulates ETIMS API responses for development and testing
 */
@Injectable()
export class MockEtimsApiClient implements IEtimsApiClient {
  private readonly logger = new Logger(MockEtimsApiClient.name);

  async submitInvoice(payload: EtimsInvoicePayload): Promise<EtimsResponse> {
    this.logger.log('Mock ETIMS: Submitting invoice', {
      invoiceNumber: payload.invoiceNumber,
    });

    // Simulate API delay (1-2 seconds)
    const delay = 1000 + Math.random() * 1000;
    await new Promise((resolve) => setTimeout(resolve, delay));

    // Simulate random failure for testing (10% failure rate)
    const shouldFail = Math.random() < 0.1;

    if (shouldFail) {
      this.logger.warn('Mock ETIMS: Simulated submission failure');
      return {
        success: false,
        errors: [
          {
            code: 'ETIMS_001',
            message: 'Mock error: Invalid customer tax ID',
            field: 'customer.taxId',
          },
        ],
      };
    }

    // Generate mock ETIMS invoice ID
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 11);
    const etimsInvoiceId = `ETIMS-${timestamp}-${random}`;
    const qrCode = `QR-${etimsInvoiceId}`;

    this.logger.log('Mock ETIMS: Invoice submitted successfully', {
      invoiceNumber: payload.invoiceNumber,
      etimsInvoiceId,
    });

    return {
      success: true,
      etimsInvoiceId,
      qrCode,
      invoiceNumber: payload.invoiceNumber,
      submittedAt: new Date().toISOString(),
      validatedAt: new Date().toISOString(),
    };
  }

  async getInvoiceStatus(etimsInvoiceId: string): Promise<EtimsResponse> {
    this.logger.log('Mock ETIMS: Getting invoice status', { etimsInvoiceId });

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    return {
      success: true,
      etimsInvoiceId,
      qrCode: `QR-${etimsInvoiceId}`,
      validatedAt: new Date().toISOString(),
    };
  }

  async validateInvoice(payload: EtimsInvoicePayload): Promise<{
    valid: boolean;
    errors?: string[];
  }> {
    this.logger.log('Mock ETIMS: Validating invoice', {
      invoiceNumber: payload.invoiceNumber,
    });

    const errors: string[] = [];

    // Basic validation
    if (!payload.invoiceNumber) {
      errors.push('Invoice number is required');
    }

    if (!payload.customer?.name) {
      errors.push('Customer name is required');
    }

    if (!payload.items || payload.items.length === 0) {
      errors.push('Invoice must have at least one item');
    }

    if (payload.totalAmount <= 0) {
      errors.push('Total amount must be greater than zero');
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }
}

