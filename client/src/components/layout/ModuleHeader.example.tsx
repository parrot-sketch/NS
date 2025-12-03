/**
 * ModuleHeader Usage Example
 * Demonstrates proper usage with separation of concerns
 * 
 * This file shows how to use ModuleHeader with useSearch and useFilters hooks
 * for optimal separation of business logic from UI
 */

"use client";

import { useCallback } from "react";
import { Plus, Download, Filter } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSearch, useFilters } from "@/hooks";
import { ModuleHeader } from "@/components/layout";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";

/**
 * Example: Items Module Page
 * Shows proper integration of ModuleHeader with hooks
 */
export default function ItemsPageExample() {
  const router = useRouter();

  // Search logic - separated into custom hook
  const { query, setQuery, isSearching, inputRef } = useSearch({
    initialValue: "",
    debounceMs: 300,
    shortcut: "/",
    onSearch: (searchQuery) => {
      // Handle search - could call API, update state, etc.
      console.log("Searching for:", searchQuery);
      // Example: fetchItems({ search: searchQuery });
    },
  });

  // Filter logic - separated into custom hook
  const filterConfigs: FilterConfig[] = [
    {
      label: "Status",
      key: "status",
      options: [
        { label: "All", value: "all" },
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
      defaultValue: "all",
    },
    {
      label: "Category",
      key: "category",
      options: [
        { label: "All Categories", value: "all" },
        { label: "Medical Supplies", value: "medical" },
        { label: "Equipment", value: "equipment" },
      ],
      defaultValue: "all",
    },
  ];

  const { activeFilters, setFilter, clearFilter, clearAllFilters } = useFilters({
    filters: filterConfigs,
    onFilterChange: (filters) => {
      // Handle filter changes - could call API, update state, etc.
      console.log("Filters changed:", filters);
      // Example: fetchItems({ filters });
    },
  });

  // Action handlers - clear and focused
  const handleCreateItem = useCallback(() => {
    router.push("/items/new");
  }, [router]);

  const handleExport = useCallback(() => {
    console.log("Exporting items...");
    // Example: exportItems({ filters: activeFilters, search: query });
  }, [activeFilters, query]);

  // Action buttons with permissions
  const actions: ActionButton[] = [
    {
      label: "New Item",
      onClick: handleCreateItem,
      variant: "primary",
      icon: <Plus className="h-4 w-4" />,
      permission: "products.create",
    },
    {
      label: "Export",
      onClick: handleExport,
      variant: "outline",
      icon: <Download className="h-4 w-4" />,
      permission: "products.view",
    },
  ];

  // Breadcrumbs
  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Items", href: "/items" },
  ];

  // Stats/metrics
  const stats = [
    {
      label: "Total Items",
      value: "1,234",
      trend: { value: 12, isPositive: true },
    },
    {
      label: "Low Stock",
      value: "23",
      trend: { value: -5, isPositive: true },
    },
  ];

  // Filter configs with onChange handlers
  const filtersWithHandlers: FilterConfig[] = filterConfigs.map((filter) => ({
    ...filter,
    value: activeFilters[filter.key as keyof typeof activeFilters] as string,
    onChange: (value: string) => setFilter(filter.key, value),
    onClear: () => clearFilter(filter.key),
  }));

  return (
    <ModuleHeader
      title="All Items"
      subtitle="Manage your product catalog"
      breadcrumbs={breadcrumbs}
      search={{
        placeholder: "Search in Items",
        value: query,
        onChange: setQuery,
        shortcut: "/",
        onSearch: (q) => console.log("Search:", q),
      }}
      filters={filtersWithHandlers}
      viewOptions={{
        current: "list",
        options: ["list", "grid"],
        onChange: (view) => console.log("View changed to:", view),
      }}
      actions={actions}
      stats={stats}
    />
  );
}

/**
 * Key Principles Demonstrated:
 * 
 * 1. Separation of Concerns:
 *    - Business logic (search, filters) in custom hooks
 *    - UI logic in components
 *    - Data fetching/API calls separate
 * 
 * 2. Type Safety:
 *    - All props properly typed
 *    - Filter values type-safe
 *    - Action handlers typed
 * 
 * 3. Security:
 *    - Permission checks on actions
 *    - Input validation in hooks
 *    - Safe defaults
 * 
 * 4. User Experience:
 *    - Keyboard shortcuts
 *    - Debounced search
 *    - Clear visual feedback
 *    - Accessible components
 * 
 * 5. Clean Code:
 *    - Single responsibility per component
 *    - Reusable hooks
 *    - Clear naming
 *    - Proper exports
 */


















