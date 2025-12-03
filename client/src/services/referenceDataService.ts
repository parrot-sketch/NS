/**
 * Reference Data Service
 * API service for categories, brands, manufacturers, and units of measure
 * Separation of concerns: Pure API calls, no business logic
 */

import { apiClient } from "@/lib/api/client";
import type { ApiResponse, PaginatedResponse } from "@/types";

// Response types matching backend DTOs
interface CategoryListResponseDto {
  items: Category[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface BrandListResponseDto {
  items: Brand[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ManufacturerListResponseDto {
  items: Manufacturer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface UnitListResponseDto {
  items: UnitOfMeasure[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Types
export interface Category {
  id: string;
  name: string;
  code?: string;
  description?: string;
  parentId?: string;
  status: "ACTIVE" | "INACTIVE";
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Brand {
  id: string;
  name: string;
  code?: string;
  description?: string;
  website?: string;
  country?: string;
  status: "ACTIVE" | "INACTIVE" | "DISCONTINUED";
  createdAt: string;
  updatedAt: string;
}

export interface Manufacturer {
  id: string;
  name: string;
  code?: string;
  legalName?: string;
  description?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED" | "BLACKLISTED";
  createdAt: string;
  updatedAt: string;
}

export interface UnitOfMeasure {
  id: string;
  name: string;
  code: string;
  symbol?: string;
  type: "COUNT" | "WEIGHT" | "VOLUME" | "LENGTH" | "AREA" | "TIME" | "TEMPERATURE";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryData {
  name: string;
  code?: string;
  description?: string;
  parentId?: string;
  displayOrder?: number;
}

export interface CreateBrandData {
  name: string;
  code?: string;
  description?: string;
  website?: string;
  country?: string;
}

export interface CreateManufacturerData {
  name: string;
  code?: string;
  legalName?: string;
  description?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
}

export interface CreateUnitData {
  name: string;
  code: string;
  symbol?: string;
  type: "COUNT" | "WEIGHT" | "VOLUME" | "LENGTH" | "AREA" | "TIME" | "TEMPERATURE";
}

export const referenceDataService = {
  // Categories
  async getCategories(): Promise<Category[]> {
    const response = await apiClient.get<CategoryListResponseDto>("/categories", {
      params: { limit: 100, page: 1 },
    });
    return response.items || [];
  },

  async createCategory(data: CreateCategoryData): Promise<ApiResponse<Category>> {
    return apiClient.post<ApiResponse<Category>>("/categories", data);
  },

  async updateCategory(id: string, data: Partial<CreateCategoryData>): Promise<ApiResponse<Category>> {
    return apiClient.patch<ApiResponse<Category>>(`/categories/${id}`, data);
  },

  async deleteCategory(id: string): Promise<void> {
    return apiClient.delete(`/categories/${id}`);
  },

  // Brands
  async getBrands(): Promise<Brand[]> {
    const response = await apiClient.get<BrandListResponseDto>("/brands", {
      params: { limit: 100, page: 1 },
    });
    return response.items || [];
  },

  async createBrand(data: CreateBrandData): Promise<ApiResponse<Brand>> {
    return apiClient.post<ApiResponse<Brand>>("/brands", data);
  },

  async updateBrand(id: string, data: Partial<CreateBrandData>): Promise<ApiResponse<Brand>> {
    return apiClient.patch<ApiResponse<Brand>>(`/brands/${id}`, data);
  },

  async deleteBrand(id: string): Promise<void> {
    return apiClient.delete(`/brands/${id}`);
  },

  // Manufacturers
  async getManufacturers(): Promise<Manufacturer[]> {
    const response = await apiClient.get<ManufacturerListResponseDto>("/manufacturers", {
      params: { limit: 100, page: 1 },
    });
    return response.items || [];
  },

  async createManufacturer(data: CreateManufacturerData): Promise<ApiResponse<Manufacturer>> {
    return apiClient.post<ApiResponse<Manufacturer>>("/manufacturers", data);
  },

  async updateManufacturer(id: string, data: Partial<CreateManufacturerData>): Promise<ApiResponse<Manufacturer>> {
    return apiClient.patch<ApiResponse<Manufacturer>>(`/manufacturers/${id}`, data);
  },

  async deleteManufacturer(id: string): Promise<void> {
    return apiClient.delete(`/manufacturers/${id}`);
  },

  // Units of Measure
  async getUnits(): Promise<UnitOfMeasure[]> {
    const response = await apiClient.get<UnitListResponseDto>("/units", {
      params: { limit: 100, page: 1 },
    });
    return response.items || [];
  },

  async createUnit(data: CreateUnitData): Promise<ApiResponse<UnitOfMeasure>> {
    return apiClient.post<ApiResponse<UnitOfMeasure>>("/units", data);
  },

  async updateUnit(id: string, data: Partial<CreateUnitData>): Promise<ApiResponse<UnitOfMeasure>> {
    return apiClient.patch<ApiResponse<UnitOfMeasure>>(`/units/${id}`, data);
  },

  async deleteUnit(id: string): Promise<void> {
    return apiClient.delete(`/units/${id}`);
  },
};

