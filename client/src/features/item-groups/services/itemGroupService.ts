/**
 * Item Group Service
 * API service for Item Groups (variants) management
 * Separation of concerns: API calls only, no business logic
 */

import { apiClient } from "@/lib/api";
import type {
  ItemGroup,
  CreateItemGroupData,
  UpdateItemGroupData,
  ItemGroupListResponse,
  ItemGroupQueryParams,
  ItemGroupVariant,
  CreateVariantData,
  UpdateVariantData,
} from "../types/itemGroup";
import type { ApiResponse } from "@/types";

/**
 * Item Group Service
 * Handles all API calls related to item groups
 */
export const itemGroupService = {
  /**
   * Get all item groups with pagination and filters
   */
  async getItemGroups(
    params?: ItemGroupQueryParams
  ): Promise<ApiResponse<ItemGroupListResponse>> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append("page", String(params.page));
    if (params?.limit) queryParams.append("limit", String(params.limit));
    if (params?.search) queryParams.append("search", params.search);
    if (params?.category && params.category !== "ALL") {
      queryParams.append("category", params.category);
    }
    if (params?.sortBy) queryParams.append("sortBy", params.sortBy);
    if (params?.sortOrder) queryParams.append("sortOrder", params.sortOrder);

    const response = await apiClient.get<ApiResponse<ItemGroupListResponse>>(
      `/item-groups?${queryParams.toString()}`
    );
    return response;
  },

  /**
   * Get a single item group by ID with all variants
   */
  async getItemGroupById(id: string): Promise<ApiResponse<ItemGroup>> {
    const response = await apiClient.get<ApiResponse<ItemGroup>>(`/item-groups/${id}`);
    return response;
  },

  /**
   * Create a new item group
   */
  async createItemGroup(
    data: CreateItemGroupData
  ): Promise<ApiResponse<ItemGroup>> {
    const response = await apiClient.post<ApiResponse<ItemGroup>>("/item-groups", data);
    return response;
  },

  /**
   * Update an existing item group
   */
  async updateItemGroup(
    id: string,
    data: UpdateItemGroupData
  ): Promise<ApiResponse<ItemGroup>> {
    const response = await apiClient.put<ApiResponse<ItemGroup>>(`/item-groups/${id}`, data);
    return response;
  },

  /**
   * Delete an item group
   */
  async deleteItemGroup(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/item-groups/${id}`);
    return response;
  },

  /**
   * Add a variant to an item group
   */
  async addVariant(
    itemGroupId: string,
    data: CreateVariantData
  ): Promise<ApiResponse<ItemGroupVariant>> {
    const response = await apiClient.post<ApiResponse<ItemGroupVariant>>(
      `/item-groups/${itemGroupId}/variants`,
      data
    );
    return response;
  },

  /**
   * Update a variant
   */
  async updateVariant(
    itemGroupId: string,
    variantId: string,
    data: UpdateVariantData
  ): Promise<ApiResponse<ItemGroupVariant>> {
    const response = await apiClient.put<ApiResponse<ItemGroupVariant>>(
      `/item-groups/${itemGroupId}/variants/${variantId}`,
      data
    );
    return response;
  },

  /**
   * Delete a variant
   */
  async deleteVariant(
    itemGroupId: string,
    variantId: string
  ): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(
      `/item-groups/${itemGroupId}/variants/${variantId}`
    );
    return response;
  },
};











