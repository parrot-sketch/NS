/**
 * Item Group Types
 * Type definitions for Item Groups (variants) module
 */

import type { BaseEntity } from "@/types";
import type { ProductCategory, ProductStatus } from "@/features/items/types/item";

/**
 * Variant Attribute Definition
 * Defines an attribute that variants can have (e.g., Size, Color, Dosage)
 */
export interface VariantAttribute {
  name: string; // e.g., "Size", "Color", "Dosage"
  values: string[]; // e.g., ["S", "M", "L"] or ["100mg", "200mg", "500mg"]
  required?: boolean;
}

/**
 * Variant Attribute Value
 * Actual attribute value for a specific variant
 */
export interface VariantAttributeValue {
  attributeName: string;
  value: string;
}

/**
 * Item Group Variant
 * A single variant within an item group
 */
export interface ItemGroupVariant extends BaseEntity {
  id: string;
  itemGroupId: string;
  sku: string;
  name: string;
  attributes: Record<string, string>; // e.g., {Size: "M", Color: "Blue", Dosage: "500mg"}
  unitPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  maxStockLevel?: number;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Item Group
 * Base product with multiple variants
 */
export interface ItemGroup extends BaseEntity {
  id: string;
  name: string;
  description?: string;
  category: ProductCategory;
  manufacturer?: string;
  brand?: string;
  // Variant attributes definition (what attributes variants can have)
  attributes: VariantAttribute[];
  // All variants in this group
  variants: ItemGroupVariant[];
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create Item Group DTO
 */
export interface CreateItemGroupData {
  name: string;
  description?: string;
  category: ProductCategory;
  manufacturer?: string;
  brand?: string;
  attributes: VariantAttribute[];
}

/**
 * Update Item Group DTO
 */
export interface UpdateItemGroupData extends Partial<CreateItemGroupData> {
  id: string;
}

/**
 * Create Variant DTO
 */
export interface CreateVariantData {
  itemGroupId: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  unitPrice: number;
  stockQuantity?: number;
  minStockLevel?: number;
  maxStockLevel?: number;
  status?: ProductStatus;
}

/**
 * Update Variant DTO
 */
export interface UpdateVariantData extends Partial<CreateVariantData> {
  id: string;
}

/**
 * Item Group Query Parameters
 */
export interface ItemGroupQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: ProductCategory | "ALL";
  sortBy?: "name" | "createdAt" | "variantCount";
  sortOrder?: "asc" | "desc";
}

/**
 * Item Group List Response
 */
export interface ItemGroupListResponse {
  itemGroups: ItemGroup[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Item Group Form Values
 */
export interface ItemGroupFormValues {
  name: string;
  description: string;
  category: ProductCategory;
  manufacturer: string;
  brand: string;
  attributes: VariantAttribute[];
}

/**
 * Variant Form Values
 */
export interface VariantFormValues {
  sku: string;
  name: string;
  attributes: Record<string, string>;
  unitPrice: string;
  stockQuantity: string;
  minStockLevel: string;
  maxStockLevel: string;
  status: ProductStatus;
}

















