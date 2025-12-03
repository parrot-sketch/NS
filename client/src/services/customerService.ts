/**
 * Customer Service
 * API service for customer management
 */

import { apiClient } from "@/lib/api/client";
import type { ApiResponse, PaginatedResponse } from "@/types";

export interface Customer {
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

export interface CreateCustomerData {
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

export interface UpdateCustomerData extends Partial<CreateCustomerData> {
  id: string;
}

export interface CustomerQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  sortBy?: "displayName" | "companyName" | "email" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface CustomerListResponse {
  items: Customer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const customerService = {
  /**
   * Get all customers with pagination and filtering
   */
  async getCustomers(
    params?: CustomerQueryParams
  ): Promise<CustomerListResponse> {
    return apiClient.get<CustomerListResponse>("/customers", { params });
  },

  /**
   * Get customer by ID
   */
  async getCustomerById(id: string): Promise<Customer> {
    return apiClient.get<Customer>(`/customers/${id}`);
  },

  /**
   * Create new customer
   */
  async createCustomer(data: CreateCustomerData): Promise<Customer> {
    return apiClient.post<Customer>("/customers", data);
  },

  /**
   * Update customer
   */
  async updateCustomer(id: string, data: Partial<CreateCustomerData>): Promise<Customer> {
    return apiClient.patch<Customer>(`/customers/${id}`, data);
  },

  /**
   * Delete customer
   */
  async deleteCustomer(id: string): Promise<void> {
    return apiClient.delete<void>(`/customers/${id}`);
  },
};



