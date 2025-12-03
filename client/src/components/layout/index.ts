/**
 * Layout Components
 */

// Export client-only DashboardLayout by default to prevent SSR icon serialization errors
// All pages should use this instead of the direct DashboardLayout import
export { default as DashboardLayout } from "./ClientDashboardLayout";
export { default as ModuleHeader } from "./ModuleHeader";
export { default as SearchBar } from "./SearchBar";
export { default as FilterDropdown } from "./FilterDropdown";
export { default as Breadcrumbs } from "./Breadcrumbs";
export type {
  ModuleHeaderProps,
  SearchConfig,
  FilterConfig,
  FilterOption,
  ActionButton,
  ViewType,
  ViewConfig,
  HeaderStat,
  BreadcrumbItem,
} from "./types";
