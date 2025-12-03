/**
 * ETIMS Invoice Payload Value Object
 * Represents the data structure required for submitting an invoice to ETIMS
 */
export interface EtimsInvoicePayload {
  invoiceNumber: string;
  invoiceDate: string; // ISO date format
  customer: {
    name: string;
    taxId?: string; // KRA PIN if available
    email?: string;
    phone?: string;
    address?: string;
  };
  items: Array<{
    productCode: string; // Product SKU
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate: number; // VAT rate (e.g., 16)
    totalAmount: number;
  }>;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: string;
  referenceNumber?: string;
}

