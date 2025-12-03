/**
 * useFilters Hook
 * Handles filter state and logic
 * Separation of concerns: Business logic separated from UI
 */

import { useState, useCallback, useMemo } from "react";
import type { FilterConfig, FilterOption } from "@/components/layout/types";

export interface UseFiltersOptions<T extends Record<string, any> = Record<string, any>> {
  filters: FilterConfig[];
  onFilterChange?: (filters: T) => void;
}

export interface UseFiltersReturn<T extends Record<string, any> = Record<string, any>> {
  activeFilters: T;
  setFilter: <K extends keyof T>(key: K, value: T[K]) => void;
  clearFilter: (key: keyof T) => void;
  clearAllFilters: () => void;
  hasActiveFilters: boolean;
  getFilterValue: <K extends keyof T>(key: K) => T[K] | undefined;
}

/**
 * Custom hook for managing filters
 * Type-safe filter management with validation
 */
export function useFilters<T extends Record<string, any> = Record<string, any>>({
  filters,
  onFilterChange,
}: UseFiltersOptions<T>): UseFiltersReturn<T> {
  // Initialize filters with default values
  const initialFilters = useMemo(() => {
    const defaults: Partial<T> = {};
    filters.forEach((filter) => {
      if (filter.defaultValue !== undefined) {
        (defaults as any)[filter.key] = filter.defaultValue;
      }
    });
    return defaults as T;
  }, [filters]);

  const [activeFilters, setActiveFilters] = useState<T>(initialFilters);

  const setFilter = useCallback(
    <K extends keyof T>(key: K, value: T[K]) => {
      setActiveFilters((prev) => {
        const updated = { ...prev, [key]: value };
        onFilterChange?.(updated);
        return updated;
      });
    },
    [onFilterChange]
  );

  const clearFilter = useCallback(
    (key: keyof T) => {
      setActiveFilters((prev) => {
        const updated = { ...prev };
        delete updated[key];
        onFilterChange?.(updated);
        return updated;
      });
    },
    [onFilterChange]
  );

  const clearAllFilters = useCallback(() => {
    setActiveFilters(initialFilters);
    onFilterChange?.(initialFilters);
  }, [initialFilters, onFilterChange]);

  const hasActiveFilters = useMemo(() => {
    return Object.keys(activeFilters).length > 0;
  }, [activeFilters]);

  const getFilterValue = useCallback(
    <K extends keyof T>(key: K): T[K] | undefined => {
      return activeFilters[key];
    },
    [activeFilters]
  );

  return {
    activeFilters,
    setFilter,
    clearFilter,
    clearAllFilters,
    hasActiveFilters,
    getFilterValue,
  };
}


















