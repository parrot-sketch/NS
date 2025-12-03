/**
 * ETIMS Response Value Object
 * Represents the response structure from ETIMS API
 */
export interface EtimsResponse {
  success: boolean;
  etimsInvoiceId?: string; // KRA-validated invoice ID
  qrCode?: string; // QR code data
  invoiceNumber?: string; // KRA invoice number
  submittedAt?: string; // ISO timestamp
  validatedAt?: string; // ISO timestamp
  errors?: Array<{
    code: string;
    message: string;
    field?: string;
  }>;
}

