/**
 * Location Service
 * API service for location/warehouse management
 */

import { apiClient } from "@/lib/api/client";
import type { ApiResponse, PaginatedResponse } from "@/types";

export type LocationType =
  | "WAREHOUSE"
  | "PHARMACY"
  | "CLINIC"
  | "STORAGE_ROOM"
  | "LABORATORY"
  | "OPERATING_ROOM"
  | "EMERGENCY_ROOM";

export interface Location {
  id: string;
  name: string;
  code: string;
  type: LocationType;
  description?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  zipCode?: string | null;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive: boolean;
  isDefault: boolean;
  hasConfiguration?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLocationData {
  name: string;
  code: string;
  type: LocationType;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  isActive?: boolean;
  isDefault?: boolean;
}

export interface UpdateLocationData extends Partial<CreateLocationData> {}

export interface LocationQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: LocationType;
  isActive?: boolean;
  isDefault?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface LocationListResponse extends PaginatedResponse<Location> {}

export const locationService = {
  // Get all locations
  // Note: Backend returns LocationListResponseDto directly (not wrapped in ApiResponse)
  async getAll(params?: LocationQueryParams): Promise<LocationListResponse> {
    return apiClient.get<LocationListResponse>("/locations", { params });
  },

  // Get location by ID
  async getById(id: string): Promise<ApiResponse<Location>> {
    return apiClient.get<ApiResponse<Location>>(`/locations/${id}`);
  },

  // Get default location
  async getDefault(): Promise<ApiResponse<Location | null>> {
    return apiClient.get<ApiResponse<Location | null>>("/locations/default");
  },

  // Create location
  async create(data: CreateLocationData): Promise<ApiResponse<Location>> {
    return apiClient.post<ApiResponse<Location>>("/locations", data);
  },

  // Update location
  async update(id: string, data: UpdateLocationData): Promise<ApiResponse<Location>> {
    return apiClient.patch<ApiResponse<Location>>(`/locations/${id}`, data);
  },

  // Delete location
  async delete(id: string): Promise<void> {
    return apiClient.delete(`/locations/${id}`);
  },
};

