/**
 * Vendor Service
 * API calls for the purchases/vendors module
 */

import { apiClient } from "@/lib/api/client";
import type { ApiResponse, PaginatedResponse } from "@/types";
import type { CreateVendorData } from "../types/vendor";

export interface Vendor {
  id: string;
  displayName: string;
  email?: string;
  workPhone?: string;
  mobilePhone?: string;
  vendorLanguage?: string;
  currency?: string;
  paymentTerms?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VendorQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  currency?: string;
}

export const vendorService = {
  async getVendors(params?: VendorQueryParams): Promise<PaginatedResponse<Vendor>> {
    return apiClient.get<PaginatedResponse<Vendor>>("/vendors", { params });
  },

  async getVendorById(id: string): Promise<ApiResponse<Vendor>> {
    return apiClient.get<ApiResponse<Vendor>>(`/vendors/${id}`);
  },

  async createVendor(data: CreateVendorData): Promise<ApiResponse<Vendor>> {
    return apiClient.post<ApiResponse<Vendor>>("/vendors", data);
  },
};


















