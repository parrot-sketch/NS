/**
 * Items Module Constants
 * Constants specific to the Items module
 */

import type { ProductCategory, ProductStatus } from "./types/item";

/**
 * Product Categories (matches backend enum)
 */
export const PRODUCT_CATEGORIES: Array<{
  value: ProductCategory;
  label: string;
  description?: string;
}> = [
  { value: "MEDICATION", label: "Medication", description: "Pharmaceuticals and drugs" },
  {
    value: "MEDICAL_DEVICE",
    label: "Medical Device",
    description: "Medical equipment and devices",
  },
  {
    value: "CONSUMABLE",
    label: "Consumable",
    description: "Disposable medical supplies",
  },
  { value: "EQUIPMENT", label: "Equipment", description: "Medical equipment" },
  { value: "SUPPLY", label: "Supply", description: "General medical supplies" },
  { value: "OTHER", label: "Other", description: "Other items" },
];

/**
 * Product Statuses (matches backend enum)
 */
export const PRODUCT_STATUSES: Array<{
  value: ProductStatus;
  label: string;
  color?: string;
}> = [
  { value: "ACTIVE", label: "Active", color: "success" },
  { value: "INACTIVE", label: "Inactive", color: "default" },
  {
    value: "DISCONTINUED",
    label: "Discontinued",
    color: "warning",
  },
  { value: "EXPIRED", label: "Expired", color: "error" },
];

/**
 * Common Units for Medical Inventory
 */
export const UNITS = [
  { value: "unit", label: "Unit" },
  { value: "piece", label: "Piece" },
  { value: "box", label: "Box" },
  { value: "pack", label: "Pack" },
  { value: "bottle", label: "Bottle" },
  { value: "vial", label: "Vial" },
  { value: "kg", label: "Kilogram (kg)" },
  { value: "g", label: "Gram (g)" },
  { value: "mg", label: "Milligram (mg)" },
  { value: "L", label: "Liter (L)" },
  { value: "mL", label: "Milliliter (mL)" },
  { value: "tablet", label: "Tablet" },
  { value: "capsule", label: "Capsule" },
  { value: "dose", label: "Dose" },
] as const;

















