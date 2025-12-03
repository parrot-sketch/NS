/**
 * Item Groups Feature Module
 * Exports for the Item Groups module
 */

// Types
export type {
  ItemGroup,
  ItemGroupVariant,
  VariantAttribute,
  VariantAttributeValue,
  CreateItemGroupData,
  UpdateItemGroupData,
  CreateVariantData,
  UpdateVariantData,
  ItemGroupQueryParams,
  ItemGroupListResponse,
  ItemGroupFormValues,
  VariantFormValues,
} from "./types/itemGroup";

// Hooks
export { useItemGroups } from "./hooks/useItemGroups";
export { useItemGroup } from "./hooks/useItemGroup";
export { useItemGroupForm } from "./hooks/useItemGroupForm";
export type { UseItemGroupsOptions, UseItemGroupsReturn } from "./hooks/useItemGroups";
export type { UseItemGroupOptions, UseItemGroupReturn } from "./hooks/useItemGroup";
export type { UseItemGroupFormOptions, UseItemGroupFormReturn, FormError } from "./hooks/useItemGroupForm";

// Services
export { itemGroupService } from "./services/itemGroupService";

// Components
export { default as ItemGroupsList } from "./components/ItemGroupsList";
export { default as ItemGroupForm } from "./components/ItemGroupForm";
export { default as VariantManager } from "./components/VariantManager";

