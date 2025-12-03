import { EtimsInvoicePayload, EtimsResponse } from '../../domain/value-objects';

/**
 * ETIMS API Client Interface
 * Defines the contract for ETIMS API clients (both mock and production)
 */
export interface IEtimsApiClient {
  /**
   * Submit an invoice to ETIMS
   */
  submitInvoice(payload: EtimsInvoicePayload): Promise<EtimsResponse>;

  /**
   * Get the status of an invoice from ETIMS
   */
  getInvoiceStatus(etimsInvoiceId: string): Promise<EtimsResponse>;

  /**
   * Validate invoice data before submission
   */
  validateInvoice(payload: EtimsInvoicePayload): Promise<{ valid: boolean; errors?: string[] }>;
}

