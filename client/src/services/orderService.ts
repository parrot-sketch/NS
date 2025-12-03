/**
 * Order/Purchase Order Service
 * API service for purchase order management
 */

import { apiClient } from "@/lib/api/client";
import type { PaginatedResponse } from "@/types";

export type OrderStatus = "PENDING" | "APPROVED" | "ORDERED" | "IN_TRANSIT" | "RECEIVED" | "CANCELLED";

export interface OrderItem {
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
  totalPrice: number;
  createdAt?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  supplierId: string;
  supplier?: {
    id: string;
    displayName: string;
    companyName?: string | null;
    email?: string | null;
  } | null;
  status: OrderStatus;
  orderDate: string;
  expectedDeliveryDate?: string | null;
  totalAmount: number;
  notes?: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface CreateOrderItemData {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateOrderData {
  supplierId: string;
  orderDate?: string;
  expectedDeliveryDate?: string;
  items: CreateOrderItemData[];
  notes?: string;
}

export interface UpdateOrderData extends Partial<CreateOrderData> {
  id: string;
  status?: OrderStatus;
}

export interface OrderQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: OrderStatus;
  supplierId?: string;
  orderDateFrom?: string;
  orderDateTo?: string;
  sortBy?: "orderNumber" | "orderDate" | "totalAmount" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface OrderListResponse {
  items: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const orderService = {
  /**
   * Get all orders with pagination and filtering
   */
  async getOrders(params?: OrderQueryParams): Promise<OrderListResponse> {
    return apiClient.get<OrderListResponse>("/orders", { params });
  },

  /**
   * Get order by ID
   * Backend returns OrderResponseDto directly, not wrapped in ApiResponse
   */
  async getOrderById(id: string): Promise<Order> {
    return apiClient.get<Order>(`/orders/${id}`);
  },

  /**
   * Create new purchase order
   * Backend returns OrderResponseDto directly, not wrapped in ApiResponse
   */
  async createOrder(data: CreateOrderData): Promise<Order> {
    return apiClient.post<Order>("/orders", data);
  },

  /**
   * Update purchase order
   * Backend returns OrderResponseDto directly, not wrapped in ApiResponse
   */
  async updateOrder(id: string, data: Partial<CreateOrderData>): Promise<Order> {
    return apiClient.patch<Order>(`/orders/${id}`, data);
  },

  /**
   * Update order status
   */
  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    return apiClient.patch<Order>(`/orders/${id}/status`, { status });
  },

  /**
   * Delete purchase order
   */
  async deleteOrder(id: string): Promise<void> {
    return apiClient.delete<void>(`/orders/${id}`);
  },
};
