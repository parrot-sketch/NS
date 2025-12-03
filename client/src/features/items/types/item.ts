/**
 * Item/Product Types
 * Type definitions for the Items module
 * Matches backend Prisma schema
 */

import type { BaseEntity } from "@/types";
import type { MedicalProductExtensions } from "./medical";

/**
 * Product Category (matches backend enum)
 */
export type ProductCategory =
  | "MEDICATION"
  | "MEDICAL_DEVICE"
  | "CONSUMABLE"
  | "EQUIPMENT"
  | "SUPPLY"
  | "OTHER";

/**
 * Product Status (matches backend enum)
 */
export type ProductStatus = "ACTIVE" | "INACTIVE" | "DISCONTINUED" | "EXPIRED";

/**
 * Item/Product interface (matches backend Product model)
 * Extended with medical-specific fields for healthcare compliance
 */
export interface Item extends BaseEntity, Partial<MedicalProductExtensions> {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category: ProductCategory;
  unit: string;
  unitPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  maxStockLevel?: number;
  trackInventory?: boolean;
  expiryDate?: string;
  batchNumber?: string;
  status: ProductStatus;
  requiresDoubleWitness?: boolean;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  // Reference data relations
  brand?: { id: string; name: string; code?: string | null } | null;
  manufacturer?: { id: string; name: string; code?: string | null } | null; // Manufacturer relation object
  categoryRelation?: { id: string; name: string; code?: string | null } | null;
  unitOfMeasure?: { id: string; name: string; code: string; symbol?: string | null } | null;
  // Account relations (for financial tracking)
  salesAccount?: { id: string; code: string; name: string; type: string } | null;
  purchaseAccount?: { id: string; code: string; name: string; type: string } | null;
  inventoryAccount?: { id: string; code: string; name: string; type: string } | null;
  // Inventory status (aggregated from InventoryLocation)
  inventoryStatus?: {
    totalQuantity: number;
    totalAvailable: number;
    totalReserved: number;
    locations: Array<{
      locationId: string;
      locationName: string;
      quantity: number;
      availableQuantity: number;
      lots?: Array<{
        id: string;
        lotNumber: string;
        quantity: number;
        availableQuantity: number;
        reservedQuantity: number;
        expiryDate: string | null;
        receivedDate: string;
        receivedFrom: string | null;
        manufacturerLotNumber: string | null;
        serialNumbers: any;
        unitCost: number;
        totalCost: number;
      }>;
    }>;
  } | null;
}

/**
 * Create Item DTO
 */
export interface CreateItemData {
  locationId?: string; // Location for initial stock (optional, defaults to default location)
  sku: string;
  name: string;
  description?: string;
  category: ProductCategory;
  categoryId?: string; // Use Category entity relation
  unit: string;
  unitOfMeasureId?: string; // Use UnitOfMeasure entity relation
  unitPrice: number;
  stockQuantity?: number;
  minStockLevel?: number;
  maxStockLevel?: number;
  expiryDate?: string;
  batchNumber?: string;
  manufacturer?: string; // Legacy field
  manufacturerId?: string; // Use Manufacturer entity relation
  brandId?: string; // Use Brand entity relation
  status?: ProductStatus;
  // Account IDs (for financial tracking)
  salesAccountId?: string;
  purchaseAccountId?: string;
  inventoryAccountId?: string;
  // Inventory costing
  costingMethod?: "FEFO" | "FIFO" | "LIFO" | "WEIGHTED_AVERAGE" | "SPECIFIC_ID" | "STANDARD_COST";
}

/**
 * Update Item DTO
 */
export interface UpdateItemData extends Partial<CreateItemData> {
  id: string;
}

/**
 * Item Query Parameters
 */
export interface ItemQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: ProductCategory | "ALL";
  categoryId?: string;
  brandId?: string;
  manufacturerId?: string;
  status?: ProductStatus | "ALL";
  sortBy?: "name" | "sku" | "stockQuantity" | "unitPrice" | "createdAt";
  sortOrder?: "asc" | "desc";
  inventoryOnly?: boolean;
  trackInventory?: boolean;
  // Backend filtering parameters (from Phase 1)
  hasStock?: boolean;
  locationId?: string;
}

/**
 * Item List Response
 */
export interface ItemListResponse {
  items: Item[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Item Type
 */
export type ItemType = "GOODS" | "SERVICE";

export interface ProductLookupResponse {
  id: string;
  sku: string;
  name: string;
  description?: string | null;
  gtin?: string | null;
  ndc?: string | null;
  udi?: string | null;
  serialNumber?: string | null;
  batchNumber?: string | null;
  unitPrice: string;
  stockQuantity: number;
  minStockLevel: number;
  maxStockLevel?: number | null;
  expiryDate?: string | null;
  status: ProductStatus;
  brand?: { id: string; name: string } | null;
  manufacturer?: { id: string; name: string } | null;
  category?: { id: string; name: string } | null;
  unitOfMeasure?: { id: string; name: string; code: string } | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Item Form Values (Enhanced to match Zoho structure)
 */
export interface ItemFormValues {
  // Type & Basic
  type: ItemType;
  sku: string;
  name: string;
  unit: string;
  returnable: boolean;
  
  // Description
  description: string;
  category: ProductCategory;
  
  // Physical Attributes
  length: string;
  width: string;
  height: string;
  dimensionUnit: string;
  weight: string;
  weightUnit: string;
  
  // Identification
  manufacturer: string;
  brand: string;
  upc: string;
  mpn: string;
  ean: string;
  isbn: string;
  batchNumber: string;
  
  // Medical Barcode Identifiers
  gtin: string;
  ndc: string;
  udi: string;
  serialNumber: string;
  
  // Sales Information
  sellable: boolean;
  sellingPrice: string;
  unitPrice: string;
  salesAccount: string;
  salesDescription: string;
  salesTax: string;
  
  // Purchase Information
  purchasable: boolean;
  costPrice: string;
  purchaseAccount: string;
  purchaseDescription: string;
  purchaseTax: string;
  preferredVendor: string;
  
  // Inventory Tracking
  trackInventory: boolean;
  inventoryAccount: string;
  valuationMethod: string;
  reorderPoint: string;
  stockQuantity: string;
  locationId: string; // Location for initial stock (required when stockQuantity > 0)
  minStockLevel: string;
  maxStockLevel: string;
  
  // Additional
  expiryDate: string;
  status: ProductStatus;
}


