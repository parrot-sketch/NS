/**
 * Custom Hooks
 * Reusable React hooks
 */

export { useTheme } from "./useTheme";
export {
  useAuth,
  usePermission,
  usePermissions,
  useRequireAuth,
  useRequirePermission,
} from "./useAuth";
export { useSearch } from "./useSearch";
export { useFilters } from "./useFilters";
export { useBarcodeScanner } from "./useBarcodeScanner";
export { useOnboarding } from "./useOnboarding";
export { useUnsavedChanges } from "./useUnsavedChanges";
export type { UseSearchOptions, UseSearchReturn } from "./useSearch";
export type { UseFiltersOptions, UseFiltersReturn } from "./useFilters";
export type {
  UseBarcodeScannerOptions,
  UseBarcodeScannerReturn,
} from "./useBarcodeScanner";

