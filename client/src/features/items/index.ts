/**
 * Items Feature Module
 * Exports for the Items module
 */

// Types
export type {
  Item,
  CreateItemData,
  UpdateItemData,
  ItemQueryParams,
  ItemListResponse,
  ItemFormValues,
  ProductCategory,
  ProductStatus,
} from "./types/item";

// Medical Types
export type {
  MedicalProductExtensions,
  BarcodeData,
  ExpirationAlert,
  ExpirationAlertLevel,
  TemperatureRange,
  RecallStatus,
} from "./types/medical";
export { calculateExpirationAlert } from "./types/medical";

// Hooks
export { useItems } from "./hooks/useItems";
export { useItem } from "./hooks/useItem";
export { useItemForm } from "./hooks/useItemForm";
export type { UseItemsOptions, UseItemsReturn } from "./hooks/useItems";
export type { UseItemOptions, UseItemReturn } from "./hooks/useItem";
export type {
  UseItemFormOptions,
  UseItemFormReturn,
  FormError,
} from "./hooks/useItemForm";

// Components
export { default as ItemsList } from "./components/ItemsList";
export { default as ItemForm } from "./components/ItemForm";
export type { ItemFormProps } from "./components/ItemForm";

// Constants
export { PRODUCT_CATEGORIES, PRODUCT_STATUSES, UNITS } from "./constants";

