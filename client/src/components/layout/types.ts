/**
 * Layout Component Types
 * Type definitions for layout-related components
 */

import type { ComponentType, ReactNode } from "react";
import type { ButtonVariant } from "@/components/ui/Button";

/**
 * Filter option for dropdown filters
 */
export interface FilterOption<T = string> {
  label: string;
  value: T;
  count?: number;
  disabled?: boolean;
}

/**
 * Filter configuration
 */
export interface FilterConfig<T = string> {
  label: string;
  key: string;
  type?: string;
  options: FilterOption<T>[];
  value?: T;
  defaultValue?: T;
  placeholder?: string;
  onChange?: (value: T) => void;
  onClear?: () => void;
}

/**
 * Action button configuration
 */
export interface ActionButton {
  label: string;
  onClick: () => void;
  variant?: ButtonVariant;
  icon?: ReactNode | ComponentType<{ className?: string }>;
  disabled?: boolean;
  permission?: string;
  tooltip?: string;
}

/**
 * View option for switching between list/grid/kanban
 */
export type ViewType = "list" | "grid" | "kanban";

/**
 * View configuration
 */
export interface ViewConfig {
  current: ViewType;
  options: ViewType[];
  onChange: (view: ViewType) => void;
}

/**
 * Search configuration
 */
export interface SearchConfig {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSearch?: (query: string) => void;
  shortcut?: string; // Keyboard shortcut key (e.g., "/")
  debounceMs?: number;
  suggestions?: string[];
  showAdvanced?: boolean;
}

/**
 * Stats/metrics to display in header
 */
export interface HeaderStat {
  label: string;
  value: string | number;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  icon?: ReactNode;
}

/**
 * Module Header Props
 */
export interface ModuleHeaderProps {
  title: string;
  subtitle?: string;
  /**
   * @deprecated Use subtitle instead. Included for backwards compatibility.
   */
  description?: string;
  /**
   * @deprecated Use actions instead. Included for backwards compatibility.
   */
  actionButtons?: ActionButton[];
  primaryActions?: ActionButton[];
  secondaryActions?: ActionButton[];
  search?: SearchConfig;
  filters?: FilterConfig<any>[];
  viewOptions?: ViewConfig;
  actions?: ActionButton[];
  stats?: HeaderStat[];
  breadcrumbs?: BreadcrumbItem[];
  className?: string;
}

/**
 * Breadcrumb item
 */
export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: ReactNode | ComponentType<{ className?: string }>;
}

