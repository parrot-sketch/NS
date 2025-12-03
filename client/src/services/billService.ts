/**
 * Bill Service
 * API service for bill management
 */

import { apiClient } from "@/lib/api/client";

export type BillStatus = "DRAFT" | "UNPAID" | "PARTIALLY_PAID" | "PAID" | "OVERDUE" | "CANCELLED";

export interface BillItem {
  id?: string;
  productId: string;
  productName?: string;
  product?: {
    id: string;
    name: string;
    sku: string;
    unitPrice: number;
  } | null;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
  amount: number;
  description?: string;
}

export interface Bill {
  id: string;
  billNumber: string;
  supplierId: string;
  supplierName?: string;
  supplier?: {
    id: string;
    displayName: string;
    companyName?: string | null;
    email?: string | null;
  } | null;
  orderId?: string;
  orderNumber?: string;
  order?: {
    id: string;
    orderNumber: string;
  } | null;
  status: BillStatus;
  billDate: string;
  dueDate?: string | null;
  paymentTerms?: string | null;
  subject?: string | null;
  taxExclusive: boolean;
  subtotal: number;
  discount?: number;
  adjustment?: number;
  totalAmount: number;
  paidAmount: number;
  notes?: string | null;
  customerNotes?: string | null;
  termsConditions?: string | null;
  items: BillItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateBillItemData {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
  description?: string;
}

export interface CreateBillData {
  supplierId: string;
  orderId?: string;
  billNumber?: string;
  billDate: string;
  dueDate?: string;
  paymentTerms?: string;
  subject?: string;
  taxExclusive?: boolean;
  items: CreateBillItemData[];
  discount?: number;
  adjustment?: number;
  notes?: string;
  customerNotes?: string;
  termsConditions?: string;
}

export interface UpdateBillData extends Partial<CreateBillData> {
  id: string;
  status?: BillStatus;
}

export interface BillQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: BillStatus;
  supplierId?: string;
  orderId?: string;
  sortBy?: "billNumber" | "billDate" | "totalAmount" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface BillListResponse {
  bills: Bill[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const billService = {
  /**
   * Get all bills with pagination and filtering
   */
  async getBills(params?: BillQueryParams): Promise<BillListResponse> {
    return apiClient.get<BillListResponse>("/bills", { params });
  },

  /**
   * Get bill by ID
   * Backend returns BillResponseDto directly, not wrapped in ApiResponse
   */
  async getBillById(id: string): Promise<Bill> {
    return apiClient.get<Bill>(`/bills/${id}`);
  },

  /**
   * Create new bill
   * Backend returns BillResponseDto directly, not wrapped in ApiResponse
   */
  async createBill(data: CreateBillData): Promise<Bill> {
    return apiClient.post<Bill>("/bills", data);
  },

  /**
   * Update bill
   * Backend returns BillResponseDto directly, not wrapped in ApiResponse
   */
  async updateBill(id: string, data: Partial<CreateBillData>): Promise<Bill> {
    return apiClient.patch<Bill>(`/bills/${id}`, data);
  },

  /**
   * Update bill status
   */
  async updateBillStatus(id: string, status: BillStatus): Promise<Bill> {
    return apiClient.patch<Bill>(`/bills/${id}/status`, { status });
  },

  /**
   * Delete bill
   */
  async deleteBill(id: string): Promise<void> {
    return apiClient.delete<void>(`/bills/${id}`);
  },
};



