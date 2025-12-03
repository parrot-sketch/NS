/**
 * Invoice Service
 * API service for invoice management
 */

import { apiClient } from "@/lib/api/client";

export type InvoiceStatus = "DRAFT" | "SENT" | "PARTIALLY_PAID" | "PAID" | "OVERDUE" | "CANCELLED";

export interface InvoiceItem {
  id?: string;
  productId: string;
  product?: {
    id: string;
    name: string;
    sku: string;
    unitPrice: number;
  } | null;
  quantity: number;
  unitPrice: number;
  discount?: number | null;
  taxRate?: number | null;
  amount: number;
  description?: string | null;
  createdAt?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customer?: {
    id: string;
    displayName: string;
    companyName?: string | null;
    email?: string | null;
  } | null;
  salesOrderId?: string | null;
  salesOrder?: {
    id: string;
    orderNumber: string;
  } | null;
  status: InvoiceStatus;
  invoiceDate: string;
  dueDate?: string | null;
  referenceNumber?: string | null;
  paymentTerms?: string | null;
  salesperson?: string | null;
  subject?: string | null;
  taxExclusive: boolean;
  subtotal: number;
  discount?: number | null;
  shippingCharges?: number | null;
  adjustment?: number | null;
  totalAmount: number;
  paidAmount: number;
  notes?: string | null;
  customerNotes?: string | null;
  termsConditions?: string | null;
  // ETIMS Integration Fields
  etimsStatus?: string | null;
  etimsInvoiceId?: string | null;
  etimsQrCode?: string | null;
  etimsSubmittedAt?: string | null;
  etimsValidatedAt?: string | null;
  etimsErrorMessage?: string | null;
  etimsRetryCount?: number;
  items: InvoiceItem[];
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInvoiceItemData {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
  description?: string;
}

export interface CreateInvoiceData {
  customerId: string;
  salesOrderId?: string;
  invoiceNumber?: string;
  invoiceDate: string;
  dueDate?: string;
  referenceNumber?: string;
  paymentTerms?: string;
  salesperson?: string;
  subject?: string;
  taxExclusive?: boolean;
  items: CreateInvoiceItemData[];
  discount?: number;
  shippingCharges?: number;
  adjustment?: number;
  notes?: string;
  customerNotes?: string;
  termsConditions?: string;
}

export interface UpdateInvoiceData extends Partial<CreateInvoiceData> {
  id: string;
  status?: InvoiceStatus;
}

export interface InvoiceQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: InvoiceStatus;
  customerId?: string;
  salesOrderId?: string;
  invoiceDateFrom?: string;
  invoiceDateTo?: string;
  sortBy?: "invoiceNumber" | "invoiceDate" | "totalAmount" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface InvoiceListResponse {
  items: Invoice[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface InvoicePayment {
  id: string;
  paymentNumber: string;
  invoiceId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: "ACH" | "CHECK" | "MANUAL" | "OFFLINE";
  referenceNumber?: string | null;
  notes?: string | null;
  createdById: string;
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInvoicePaymentData {
  amount: number;
  paymentDate?: string;
  paymentMethod: "ACH" | "CHECK" | "MANUAL" | "OFFLINE";
  referenceNumber?: string;
  notes?: string;
}

export const invoiceService = {
  /**
   * Get all invoices with pagination and filtering
   */
  async getInvoices(params?: InvoiceQueryParams): Promise<InvoiceListResponse> {
    return apiClient.get<InvoiceListResponse>("/invoices", { params });
  },

  /**
   * Get invoice by ID
   */
  async getInvoiceById(id: string): Promise<Invoice> {
    return apiClient.get<Invoice>(`/invoices/${id}`);
  },

  /**
   * Create new invoice
   */
  async createInvoice(data: CreateInvoiceData): Promise<Invoice> {
    return apiClient.post<Invoice>("/invoices", data);
  },

  /**
   * Create invoice from sales order
   */
  async createInvoiceFromSalesOrder(
    salesOrderId: string,
    data?: Partial<CreateInvoiceData>
  ): Promise<Invoice> {
    return apiClient.post<Invoice>(`/invoices/from-sales-order/${salesOrderId}`, data || {});
  },

  /**
   * Update invoice
   */
  async updateInvoice(id: string, data: Partial<CreateInvoiceData>): Promise<Invoice> {
    return apiClient.patch<Invoice>(`/invoices/${id}`, data);
  },

  /**
   * Record payment for an invoice
   */
  async recordPayment(
    invoiceId: string,
    data: CreateInvoicePaymentData
  ): Promise<InvoicePayment> {
    return apiClient.post<InvoicePayment>(`/invoices/${invoiceId}/payments`, data);
  },

  /**
   * Get all payments for an invoice
   */
  async getInvoicePayments(invoiceId: string): Promise<InvoicePayment[]> {
    return apiClient.get<InvoicePayment[]>(`/invoices/${invoiceId}/payments`);
  },

  /**
   * Update invoice status
   */
  async updateInvoiceStatus(id: string, status: InvoiceStatus): Promise<Invoice> {
    return apiClient.patch<Invoice>(`/invoices/${id}/status`, { status });
  },

  /**
   * Delete invoice
   */
  async deleteInvoice(id: string): Promise<void> {
    return apiClient.delete<void>(`/invoices/${id}`);
  },

  /**
   * Submit invoice to ETIMS
   */
  async submitToEtims(invoiceId: string): Promise<{ success: boolean; message?: string }> {
    return apiClient.post<{ success: boolean; message?: string }>(`/etims/invoices/${invoiceId}/submit`);
  },
};



