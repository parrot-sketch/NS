/**
 * Product Service
 * API service for product/inventory management
 */

import { apiClient } from "@/lib/api/client";
import type { Product, PaginatedResponse, ApiResponse } from "@/types";

export const productService = {
  // Get all products with pagination
  async getProducts(params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    status?: string;
  }): Promise<PaginatedResponse<Product>> {
    return apiClient.get<PaginatedResponse<Product>>("/products", { params });
  },

  // Get product by ID
  async getProductById(id: string): Promise<ApiResponse<Product>> {
    return apiClient.get<ApiResponse<Product>>(`/products/${id}`);
  },

  // Create new product
  async createProduct(data: Partial<Product>): Promise<ApiResponse<Product>> {
    return apiClient.post<ApiResponse<Product>>("/products", data);
  },

  // Update product
  async updateProduct(
    id: string,
    data: Partial<Product>
  ): Promise<ApiResponse<Product>> {
    return apiClient.put<ApiResponse<Product>>(`/products/${id}`, data);
  },

  // Delete product
  async deleteProduct(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<ApiResponse<void>>(`/products/${id}`);
  },

  // Get low stock items
  async getLowStockItems(): Promise<ApiResponse<Product[]>> {
    return apiClient.get<ApiResponse<Product[]>>("/products/low-stock");
  },

  // Get expired items
  async getExpiredItems(): Promise<ApiResponse<Product[]>> {
    return apiClient.get<ApiResponse<Product[]>>("/products/expired");
  },
};

