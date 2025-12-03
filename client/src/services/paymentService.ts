/**
 * Payment Service
 * API client for Payment operations (Payments Made)
 */

import { apiClient } from '@/lib/api/client';
import type { PaginatedResponse } from '@/types';

export enum PaymentMethod {
  ACH = 'ACH',
  CHECK = 'CHECK',
  MANUAL = 'MANUAL',
  OFFLINE = 'OFFLINE',
}

export interface Payment {
  id: string;
  paymentNumber: string;
  billId: string;
  bill?: {
    id: string;
    billNumber: string;
    totalAmount: number;
    paidAmount: number;
    status: string;
    supplier?: {
      id: string;
      displayName: string;
    } | null;
  } | null;
  amount: number;
  paymentDate: string; // ISO date string from API
  paymentMethod: PaymentMethod;
  referenceNumber?: string | null;
  notes?: string | null;
  createdById: string;
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  createdAt: string; // ISO date string from API
  updatedAt: string; // ISO date string from API
}

export interface CreatePaymentData {
  billId: string;
  amount: number;
  paymentDate?: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

export interface UpdatePaymentData {
  amount?: number;
  paymentDate?: string;
  paymentMethod?: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

export interface PaymentQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  paymentMethod?: PaymentMethod;
  billId?: string;
  paymentDateFrom?: string;
  paymentDateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaymentListResponse extends PaginatedResponse<Payment> {
  items: Payment[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class PaymentService {
  private readonly basePath = '/payments';

  /**
   * Get all payments with pagination and filtering
   */
  async getPayments(
    params?: PaymentQueryParams,
  ): Promise<PaymentListResponse> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.paymentMethod) queryParams.append('paymentMethod', params.paymentMethod);
    if (params?.billId) queryParams.append('billId', params.billId);
    if (params?.paymentDateFrom) queryParams.append('paymentDateFrom', params.paymentDateFrom);
    if (params?.paymentDateTo) queryParams.append('paymentDateTo', params.paymentDateTo);
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);

    const queryString = queryParams.toString();
    const url = queryString ? `${this.basePath}?${queryString}` : this.basePath;

    return apiClient.get<PaymentListResponse>(url);
  }

  /**
   * Get a single payment by ID
   */
  async getPaymentById(id: string): Promise<Payment> {
    return apiClient.get<Payment>(`${this.basePath}/${id}`);
  }

  /**
   * Create a new payment
   */
  async createPayment(data: CreatePaymentData): Promise<Payment> {
    return apiClient.post<Payment>(this.basePath, data);
  }

  /**
   * Update a payment
   */
  async updatePayment(
    id: string,
    data: UpdatePaymentData,
  ): Promise<Payment> {
    return apiClient.patch<Payment>(`${this.basePath}/${id}`, data);
  }

  /**
   * Delete a payment
   */
  async deletePayment(id: string): Promise<void> {
    return apiClient.delete<void>(`${this.basePath}/${id}`);
  }
}

export const paymentService = new PaymentService();



