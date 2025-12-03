/**
 * Vendor Credit Service
 * API service for vendor credit operations
 */

import { apiClient } from "@/lib/api/client";

export type VendorCreditStatus =
  | "DRAFT"
  | "APPROVED"
  | "PARTIALLY_APPLIED"
  | "FULLY_APPLIED"
  | "VOID";

export type VendorCreditType = "INVENTORY_RETURN" | "PRICE_ADJUSTMENT";

export interface VendorCreditItem {
  id: string;
  productId: string;
  productName: string;
  locationId?: string;
  locationName?: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  reason?: string;
  createdAt: string;
}

export interface VendorCredit {
  id: string;
  creditNumber: string;
  supplierId: string;
  supplierName: string;
  billId?: string;
  billNumber?: string;
  orderId?: string;
  orderNumber?: string;
  locationId?: string;
  locationName?: string;
  type: VendorCreditType;
  status: VendorCreditStatus;
  creditDate: string;
  reason?: string;
  subtotal: number;
  taxAmount?: number;
  totalAmount: number;
  appliedAmount: number;
  notes?: string;
  createdById: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
  items?: VendorCreditItem[];
}

export interface VendorCreditListResponse {
  items: VendorCredit[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface VendorCreditQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: VendorCreditStatus;
  type?: VendorCreditType;
  supplierId?: string;
  billId?: string;
  orderId?: string;
  locationId?: string;
  creditDateFrom?: string;
  creditDateTo?: string;
  sortBy?: "creditDate" | "createdAt" | "totalAmount" | "appliedAmount";
  sortOrder?: "asc" | "desc";
}

export const vendorCreditService = {
  async getVendorCredits(params: VendorCreditQueryParams = {}): Promise<VendorCreditListResponse> {
    const response = await apiClient.get<VendorCreditListResponse>("/vendor-credits", {
      params,
    });
    return response;
  },

  async getVendorCreditById(id: string): Promise<VendorCredit> {
    const response = await apiClient.get<VendorCredit>(`/vendor-credits/${id}`);
    return response;
  },
};


