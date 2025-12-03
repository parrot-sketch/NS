/**
 * Sales Order Service
 * API service for sales order management
 */

import { apiClient } from "@/lib/api/client";
import type { PaginatedResponse } from "@/types";

export type SalesOrderStatus = "DRAFT" | "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export interface SalesOrderItem {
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
  totalPrice: number;
  description?: string | null;
  createdAt?: string;
}

export interface SalesOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  fulfillmentLocationId?: string | null;
  fulfillmentLocation?: {
    id: string;
    name: string;
    code?: string | null;
  } | null;
  customer?: {
    id: string;
    displayName: string;
    companyName?: string | null;
    email?: string | null;
  } | null;
  status: SalesOrderStatus;
  orderDate: string;
  expectedShipmentDate?: string | null;
  referenceNumber?: string | null;
  paymentTerms?: string | null;
  deliveryMethod?: string | null;
  salesperson?: string | null;
  subtotal: number;
  discount?: number | null;
  shippingCharges?: number | null;
  adjustment?: number | null;
  totalAmount: number;
  customerNotes?: string | null;
  termsConditions?: string | null;
  notes?: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  items: SalesOrderItem[];
}

export interface CreateSalesOrderItemData {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
  description?: string;
}

export interface CreateSalesOrderData {
  customerId: string;
  fulfillmentLocationId?: string;
  orderDate?: string;
  expectedShipmentDate?: string;
  referenceNumber?: string;
  paymentTerms?: string;
  deliveryMethod?: string;
  salesperson?: string;
  discount?: number;
  shippingCharges?: number;
  adjustment?: number;
  items: CreateSalesOrderItemData[];
  customerNotes?: string;
  termsConditions?: string;
  notes?: string;
  autoConfirm?: boolean; // Auto-confirm order if stock is available (reserves stock immediately)
}

export interface UpdateSalesOrderData extends Partial<CreateSalesOrderData> {
  id: string;
  status?: SalesOrderStatus;
}

export interface SalesOrderQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: SalesOrderStatus;
  customerId?: string;
  orderDateFrom?: string;
  orderDateTo?: string;
  sortBy?: "orderNumber" | "orderDate" | "totalAmount" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface SalesOrderListResponse {
  items: SalesOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const salesOrderService = {
  /**
   * Get all sales orders with pagination and filtering
   */
  async getSalesOrders(params?: SalesOrderQueryParams): Promise<SalesOrderListResponse> {
    return apiClient.get<SalesOrderListResponse>("/sales-orders", { params });
  },

  /**
   * Get sales order by ID
   */
  async getSalesOrderById(id: string): Promise<SalesOrder> {
    return apiClient.get<SalesOrder>(`/sales-orders/${id}`);
  },

  /**
   * Create new sales order
   */
  async createSalesOrder(data: CreateSalesOrderData): Promise<SalesOrder> {
    return apiClient.post<SalesOrder>("/sales-orders", data);
  },

  /**
   * Update sales order
   */
  async updateSalesOrder(id: string, data: Partial<CreateSalesOrderData>): Promise<SalesOrder> {
    return apiClient.patch<SalesOrder>(`/sales-orders/${id}`, data);
  },

  /**
   * Update sales order status
   */
  async updateSalesOrderStatus(id: string, status: SalesOrderStatus): Promise<SalesOrder> {
    return apiClient.patch<SalesOrder>(`/sales-orders/${id}/status`, { status });
  },

  /**
   * Delete sales order
   */
  async deleteSalesOrder(id: string): Promise<void> {
    return apiClient.delete<void>(`/sales-orders/${id}`);
  },
};



