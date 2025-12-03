/**
 * Supplier/Vendor Service
 * API service for supplier/vendor management
 */

import { apiClient } from "@/lib/api/client";
import type { ApiResponse, PaginatedResponse } from "@/types";

export interface Supplier {
  id: string;
  displayName: string;
  salutation?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  companyName?: string | null;
  companyId?: string | null;
  email?: string | null;
  workPhone?: string | null;
  mobilePhone?: string | null;
  currency?: string | null;
  paymentTerms?: string | null;
  taxRateId?: string | null;
  language?: string | null;
  portalEnabled: boolean;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  rating?: number | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  // Legacy fields
  name?: string | null;
  contactPerson?: string | null;
  phone?: string | null;
  address?: string | null;
}

export interface CreateSupplierData {
  displayName: string;
  salutation?: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  companyId?: string;
  email?: string;
  workPhone?: string;
  mobilePhone?: string;
  currency?: string;
  paymentTerms?: string;
  taxRateId?: string;
  language?: string;
  portalEnabled?: boolean;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  notes?: string;
}

export interface UpdateSupplierData extends Partial<CreateSupplierData> {
  id: string;
}

export interface SupplierQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  sortBy?: "displayName" | "companyName" | "email" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface SupplierListResponse {
  items: Supplier[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const supplierService = {
  /**
   * Get all suppliers with pagination and filtering
   */
  async getSuppliers(
    params?: SupplierQueryParams
  ): Promise<SupplierListResponse> {
    return apiClient.get<SupplierListResponse>("/suppliers", { params });
  },

  /**
   * Get supplier by ID
   * Backend returns SupplierResponseDto directly, not wrapped in ApiResponse
   */
  async getSupplierById(id: string): Promise<Supplier> {
    return apiClient.get<Supplier>(`/suppliers/${id}`);
  },

  /**
   * Create new supplier
   * Backend returns SupplierResponseDto directly, not wrapped in ApiResponse
   */
  async createSupplier(data: CreateSupplierData): Promise<Supplier> {
    return apiClient.post<Supplier>("/suppliers", data);
  },

  /**
   * Update supplier
   * Backend returns SupplierResponseDto directly, not wrapped in ApiResponse
   */
  async updateSupplier(
    id: string,
    data: Partial<CreateSupplierData>
  ): Promise<Supplier> {
    return apiClient.patch<Supplier>(`/suppliers/${id}`, data);
  },

  /**
   * Delete supplier
   */
  async deleteSupplier(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<ApiResponse<void>>(`/suppliers/${id}`);
  },
};
