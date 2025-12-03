/**
 * Item Service
 * API service for item/product management
 * Separation of concerns: Pure API calls, no business logic
 */

import { apiClient } from "@/lib/api/client";
import type {
  Item,
  ItemListResponse,
  CreateItemData,
  UpdateItemData,
  ItemQueryParams,
  ProductLookupResponse,
} from "@/features/items/types/item";
import type { ApiResponse, PaginatedResponse } from "@/types";

export const itemService = {
  /**
   * Get all items with pagination and filtering
   */
  async getItems(
    params?: ItemQueryParams
  ): Promise<PaginatedResponse<Item> | ItemListResponse> {
    const response = await apiClient.get<PaginatedResponse<Item> | ItemListResponse>(
      "/products",
      { params }
    );
    return response;
  },

  /**
   * Get item by ID
   */
  async getItemById(id: string): Promise<ApiResponse<Item>> {
    return apiClient.get<ApiResponse<Item>>(`/products/${id}`);
  },

  /**
   * Create new item
   */
  async createItem(data: CreateItemData): Promise<ApiResponse<Item>> {
    return apiClient.post<ApiResponse<Item>>("/products", data);
  },

  /**
   * Update item
   */
  async updateItem(
    id: string,
    data: Partial<UpdateItemData>
  ): Promise<ApiResponse<Item>> {
    return apiClient.put<ApiResponse<Item>>(`/products/${id}`, data);
  },

  /**
   * Delete item
   */
  async deleteItem(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<ApiResponse<void>>(`/products/${id}`);
  },

  /**
   * Get low stock items
   */
  async getLowStockItems(): Promise<ApiResponse<Item[]>> {
    return apiClient.get<ApiResponse<Item[]>>("/products/low-stock");
  },

  /**
   * Get expired items
   */
  async getExpiredItems(): Promise<ApiResponse<Item[]>> {
    return apiClient.get<ApiResponse<Item[]>>("/products/expired");
  },

  /**
   * Bulk delete items
   */
  async bulkDeleteItems(ids: string[]): Promise<ApiResponse<void>> {
    return apiClient.post<ApiResponse<void>>("/products/bulk-delete", { ids });
  },

  /**
   * Import items from file
   */
  async importItems(file: File): Promise<ApiResponse<{ imported: number; errors: number }>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.post<ApiResponse<{ imported: number; errors: number }>>(
      "/products/import",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
  },

  /**
   * Export items to CSV
   */
  async exportItems(params?: ItemQueryParams): Promise<Blob> {
    const response = await apiClient.get<Blob>("/products/export", {
      params,
      responseType: "blob",
    });
    return response;
  },

  /**
   * Get items only from inventory (products with stock)
   * Uses backend hasStock filter for optimal performance
   */
  async getInventoryItems(
    params?: ItemQueryParams
  ): Promise<PaginatedResponse<Item> | ItemListResponse> {
    // Extract hasStock and locationId from params if present, otherwise default hasStock to true
    const { hasStock, locationId, ...restParams } = params || {};
    const queryParams = {
      ...restParams,
      hasStock: hasStock !== undefined ? hasStock : true,
      ...(locationId && { locationId }),
    };
    
    const response = await apiClient.get<PaginatedResponse<Item> | ItemListResponse>(
      "/products",
      { params: queryParams }
    );
    return response;
  },

  /**
   * Get all catalog items (including products without stock)
   * Useful for direct receives and adding new products to inventory
   */
  async getCatalogItems(
    params?: ItemQueryParams
  ): Promise<PaginatedResponse<Item> | ItemListResponse> {
    const response = await apiClient.get<PaginatedResponse<Item> | ItemListResponse>(
      "/products",
      { params }
    );
    return response;
  },

  /**
   * Get items with stock in a specific location
   * Uses backend locationId and hasStock filters
   */
  async getInventoryItemsByLocation(
    locationId: string,
    params?: ItemQueryParams
  ): Promise<PaginatedResponse<Item> | ItemListResponse> {
    // Extract hasStock from params if present, otherwise default to true
    const { hasStock, ...restParams } = params || {};
    const queryParams = {
      ...restParams,
      hasStock: hasStock !== undefined ? hasStock : true,
      locationId,
    };
    
    const response = await apiClient.get<PaginatedResponse<Item> | ItemListResponse>(
      "/products",
      { params: queryParams }
    );
    return response;
  },

  /**
   * Lookup product by identifiers
   */
  async lookupProduct(params: { gtin?: string; ndc?: string; udi?: string }): Promise<ProductLookupResponse> {
    return apiClient.get<ProductLookupResponse>("/products/lookup", { params });
  },
};


