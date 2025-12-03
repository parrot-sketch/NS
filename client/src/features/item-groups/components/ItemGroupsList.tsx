/**
 * ItemGroupsList Component
 * Displays list of item groups with search, filters, and actions
 */

"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, Download, Layers, Eye, Edit } from "lucide-react";
import { useItemGroups } from "../hooks/useItemGroups";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import type { ItemGroup, ItemGroupQueryParams } from "../types/itemGroup";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";

export default function ItemGroupsList() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const {
    itemGroups,
    total,
    page,
    limit,
    totalPages,
    isLoading,
    search,
    setSearch,
    category,
    setCategory,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    goToPage,
    setLimit,
  } = useItemGroups({ autoFetch: true });

  const categoryOptions: FilterConfig<ItemGroup["category"] | "ALL"> = {
    label: "Category",
    key: "category",
    value: category,
    defaultValue: "ALL",
    options: [
      { label: "All Categories", value: "ALL" },
      { label: "Medication", value: "MEDICATION" },
      { label: "Medical Device", value: "MEDICAL_DEVICE" },
      { label: "Consumable", value: "CONSUMABLE" },
      { label: "Equipment", value: "EQUIPMENT" },
      { label: "Supply", value: "SUPPLY" },
      { label: "Other", value: "OTHER" },
    ],
    onChange: (value) => setCategory(value),
    onClear: () => setCategory("ALL"),
  };

  const actions: ActionButton[] = useMemo(
    () => [
      {
        label: "New Item Group",
        onClick: () => router.push("/items/groups/new"),
        variant: "primary",
        icon: isClient ? Plus : undefined,
      },
      {
        label: "Import",
        onClick: () => console.log("Import item groups"),
        variant: "outline",
        icon: isClient ? Upload : undefined,
      },
      {
        label: "Export",
        onClick: () => console.log("Export item groups"),
        variant: "outline",
        icon: isClient ? Download : undefined,
      },
    ],
    [router, isClient]
  );

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Items", href: "/items" },
    { label: "Item Groups" },
  ];

  const columns: ColumnDef<ItemGroup>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Group",
        accessorKey: "name",
        sortable: true,
        cell: (row) => (
          <div>
            <div className="font-medium text-foreground">{row.name}</div>
            {row.description && (
              <div className="text-xs text-muted-foreground line-clamp-1">{row.description}</div>
            )}
          </div>
        ),
      },
      {
        id: "category",
        header: "Category",
        accessorKey: "category",
        sortable: true,
        cell: (row) => (
          <span className="text-sm capitalize">
            {row.category.replace("_", " ").toLowerCase()}
          </span>
        ),
      },
      {
        id: "variantCount",
        header: "Variants",
        sortable: true,
        cell: (row) => (
          <span className="text-sm font-medium">{row.variants?.length || 0}</span>
        ),
      },
      {
        id: "updatedAt",
        header: "Last Updated",
        accessorKey: "updatedAt",
        sortable: true,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {new Date(row.updatedAt).toLocaleDateString()}
          </span>
        ),
      },
    ],
    []
  );

  const getRowActions = useMemo(() => (group: ItemGroup) => {
    if (!isClient) return [];
    return [
      {
        label: "View",
        onClick: () => router.push(`/items/groups/${group.id}`),
        icon: <Eye className="h-4 w-4" />,
      },
      {
        label: "Edit",
        onClick: () => router.push(`/items/groups/${group.id}/edit`),
        icon: <Edit className="h-4 w-4" />,
      },
    ];
  }, [router, isClient]);

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Item Groups"
        description="Manage product variants, dosages, sizes, and configurations."
        breadcrumbs={breadcrumbs}
        search={{
          placeholder: "Search item groups...",
          value: search,
          onChange: setSearch,
        }}
        filters={[categoryOptions]}
        actions={actions}
      />

      {itemGroups.length === 0 && !isLoading ? (
        <EmptyState
          icon={isClient ? <Layers className="h-10 w-10 text-primary" /> : undefined}
          title="No Item Groups yet"
          description="Group similar products with different variants, dosages, or configurations."
          primaryAction={{
            label: "New Item Group",
            onClick: () => router.push("/items/groups/new"),
          }}
          secondaryAction={{
            label: "Learn about variants",
            onClick: () => window.open("https://inventory.zoho.com", "_blank"),
          }}
          features={[
            { label: "Variant Management", description: "Define attributes like size, dosage, color." },
            { label: "Shared Information", description: "Share descriptions, categories, and brands." },
            { label: "Centralized Stock", description: "Track stock levels per variant." },
          ]}
        />
      ) : (
        <DataTable
          columns={columns}
          data={itemGroups}
          isLoading={isLoading}
          sorting={{
            column: sortBy || "name",
            direction: sortOrder,
            onSort: (col, dir) => {
              setSortBy(col as ItemGroupQueryParams["sortBy"]);
              setSortOrder(dir);
            },
          }}
          pagination={{
            page,
            pageSize: limit,
            total,
            totalPages,
            onPageChange: goToPage,
            onPageSizeChange: setLimit,
          }}
          rowActions={getRowActions}
          emptyMessage="No item groups found"
        />
      )}
    </div>
  );
}


