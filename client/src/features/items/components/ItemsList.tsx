/**
 * ItemsList Component
 * Main component for displaying items list
 * Separation of concerns: Composes DataTable, ModuleHeader, EmptyState
 */

"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  Download,
  Edit,
  Trash2,
  Eye,
  Box,
  Package,
  ArrowDownCircle,
  Sliders,
  ShoppingCart,
  FileText,
  Copy,
  AlertTriangle,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useItems } from "../hooks/useItems";
import { referenceDataService } from "@/services/referenceDataService";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import { cn } from "@/lib/utils";
import type { Item, ProductCategory, ProductStatus } from "../types/item";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";

/**
 * ItemsList component
 * Displays list of items with search, filters, and actions
 */
export default function ItemsList() {
  const router = useRouter();
  const [view, setView] = useState<"list" | "grid">("list");
  const {
    items,
    total,
    page,
    limit,
    totalPages,
    isLoading,
    search,
    setSearch,
    category,
    setCategory,
    categoryId,
    setCategoryId,
    brandId,
    setBrandId,
    manufacturerId,
    setManufacturerId,
    status,
    setStatus,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    goToPage,
    setLimit,
  } = useItems({ autoFetch: true });

  // By default, the Items list should represent inventory-relevant items,
  // not the entire reference catalog. Filter out products explicitly marked
  // as non-inventory (trackInventory === false), while retaining the ability
  // to pull from the full catalog elsewhere (e.g. item forms, sales orders).
  const inventoryItems = useMemo(
    () => items.filter((item) => item.trackInventory !== false),
    [items]
  );

  // Fetch reference data for filters
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => referenceDataService.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: () => referenceDataService.getBrands(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: manufacturers = [] } = useQuery({
    queryKey: ["manufacturers"],
    queryFn: () => referenceDataService.getManufacturers(),
    staleTime: 5 * 60 * 1000,
  });

  // Filter configurations - Dynamic from reference data
  const categoryOptions: FilterConfig<string | "ALL"> = {
    label: "Category",
    key: "category",
    value: categoryId || category,
    defaultValue: "ALL",
    options: [
      { label: "All Categories", value: "ALL" },
      ...categories.map((cat) => ({
        label: cat.name,
        value: cat.id,
      })),
    ],
    onChange: (value) => {
      if (value === "ALL") {
        setCategoryId(undefined);
        setCategory("ALL");
      } else {
        setCategoryId(value);
        setCategory("ALL"); // Clear enum filter when using categoryId
      }
    },
    onClear: () => {
      setCategoryId(undefined);
      setCategory("ALL");
    },
  };

  const brandOptions: FilterConfig<string | "ALL"> = {
    label: "Brand",
    key: "brand",
    value: brandId || "ALL",
    defaultValue: "ALL",
    options: [
      { label: "All Brands", value: "ALL" },
      ...brands.map((brand) => ({
        label: brand.name,
        value: brand.id,
      })),
    ],
    onChange: (value) => setBrandId(value === "ALL" ? undefined : value),
    onClear: () => setBrandId(undefined),
  };

  const manufacturerOptions: FilterConfig<string | "ALL"> = {
    label: "Manufacturer",
    key: "manufacturer",
    value: manufacturerId || "ALL",
    defaultValue: "ALL",
    options: [
      { label: "All Manufacturers", value: "ALL" },
      ...manufacturers.map((mfr) => ({
        label: mfr.name,
        value: mfr.id,
      })),
    ],
    onChange: (value) => setManufacturerId(value === "ALL" ? undefined : value),
    onClear: () => setManufacturerId(undefined),
  };

  const statusOptions: FilterConfig<ProductStatus | "ALL"> = {
    label: "Status",
    key: "status",
    value: status,
    defaultValue: "ALL",
    options: [
      { label: "All Status", value: "ALL" },
      { label: "Active", value: "ACTIVE" },
      { label: "Inactive", value: "INACTIVE" },
      { label: "Discontinued", value: "DISCONTINUED" },
      { label: "Expired", value: "EXPIRED" },
    ],
    onChange: (value) => setStatus(value),
    onClear: () => setStatus("ALL"),
  };

  // Action buttons - Primary actions (New Item) and Secondary actions (Import/Export)
  const actions: ActionButton[] = useMemo(
    () => [
      {
        label: "Quick Add Item",
        onClick: () => router.push("/items/new?mode=quick"),
        variant: "primary",
        icon: <Plus className="h-4 w-4" />,
      },
      {
        label: "New Item (Full Editor)",
        onClick: () => router.push("/items/new"),
        variant: "outline",
        icon: <Box className="h-4 w-4" />,
      },
      {
        label: "Import",
        onClick: () => console.log("Import items"),
        variant: "outline",
        icon: <Upload className="h-4 w-4" />,
      },
      {
        label: "Export",
        onClick: () => console.log("Export items"),
        variant: "outline",
        icon: <Download className="h-4 w-4" />,
      },
    ],
    [router]
  );

  // Breadcrumbs
  const breadcrumbs: BreadcrumbItem[] = [{ label: "Items" }];

  // Table columns
  const columns: ColumnDef<Item>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Name",
        accessorKey: "name",
        sortable: true,
        cell: (row) => (
          <div>
            <div className="font-medium text-foreground">{row.name}</div>
            <div className="text-xs text-muted-foreground">SKU: {row.sku}</div>
          </div>
        ),
      },
      {
        id: "category",
        header: "Category",
        accessorKey: "category",
        sortable: true,
        cell: (row) => (
          <span className="text-sm">
            {row.categoryRelation?.name || row.category.replace("_", " ").toLowerCase()}
          </span>
        ),
      },
      {
        id: "brand",
        header: "Brand",
        accessorKey: "brand",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.brand?.name || "-"}
          </span>
        ),
      },
      {
        id: "manufacturer",
        header: "Manufacturer",
        accessorKey: "manufacturer",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.manufacturer?.name || "-"}
          </span>
        ),
      },
      {
        id: "stockQuantity",
        header: "Stock",
        accessorKey: "stockQuantity",
        sortable: true,
        cell: (row) => (
          <div className="text-sm">
            <span className={cn(
              row.stockQuantity <= row.minStockLevel && "text-warning font-medium"
            )}>
              {row.stockQuantity}
            </span>
            {row.minStockLevel > 0 && (
              <span className="text-xs text-muted-foreground ml-1">
                (min: {row.minStockLevel})
              </span>
            )}
          </div>
        ),
      },
      {
        id: "unitPrice",
        header: "Price",
        accessorKey: "unitPrice",
        sortable: true,
        cell: (row) => (
          <span className="text-sm font-medium">
            ${Number(row.unitPrice).toFixed(2)}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        sortable: true,
        cell: (row) => (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium",
              row.status === "ACTIVE" && "bg-success/10 text-success",
              row.status === "INACTIVE" && "bg-muted text-muted-foreground",
              row.status === "DISCONTINUED" && "bg-warning/10 text-warning",
              row.status === "EXPIRED" && "bg-error/10 text-error"
            )}
          >
            {row.status}
          </span>
        ),
      },
    ],
    []
  );

  // Row actions - Contextual actions based on product type
  const getRowActions = (item: Item) => {
    const actions: {
      label: string;
      onClick: () => void;
      icon: ReactNode;
      variant?: "default" | "destructive";
    }[] = [
      {
        label: "View Details",
        onClick: () => router.push(`/items/${item.id}`),
        icon: <Eye className="h-4 w-4" />,
      },
      {
        label: "Edit",
        onClick: () => router.push(`/items/${item.id}/edit`),
        icon: <Edit className="h-4 w-4" />,
      },
    ];

    // Add inventory-related actions if product tracks inventory
    if (item.trackInventory !== false) {
      actions.push(
        {
          label: "View Inventory",
          onClick: () => router.push(`/items/${item.id}?tab=inventory`),
          icon: <Package className="h-4 w-4" />,
        },
        {
          label: "Receive Stock",
          onClick: () => router.push(`/purchases/receives/new?productId=${item.id}&returnTo=${encodeURIComponent(`/items/${item.id}?tab=inventory`)}`),
          icon: <ArrowDownCircle className="h-4 w-4" />,
        },
        {
          label: "Adjust Stock",
          onClick: () => router.push(`/inventory/adjustments/new?productId=${item.id}&returnTo=${encodeURIComponent(`/items/${item.id}?tab=inventory`)}`),
          icon: <Sliders className="h-4 w-4" />,
        }
      );
    }

    // Add workflow actions
    actions.push(
      {
        label: "Create Purchase Order",
        onClick: () => router.push(`/purchases/orders/new?productId=${item.id}&returnTo=${encodeURIComponent(`/items/${item.id}`)}`),
        icon: <ShoppingCart className="h-4 w-4" />,
      },
      {
        label: "Create Sales Order",
        onClick: () => router.push(`/sales/orders/new?productId=${item.id}&returnTo=${encodeURIComponent(`/items/${item.id}`)}`),
        icon: <FileText className="h-4 w-4" />,
      },
      {
        label: "Duplicate",
        onClick: () => router.push(`/items/new?duplicate=${item.id}`),
        icon: <Copy className="h-4 w-4" />,
      },
      {
        label: "Delete",
        onClick: () => {
          if (confirm(`Are you sure you want to delete "${item.name}"?`)) {
            console.log("Delete item:", item.id);
            // TODO: Implement delete
          }
        },
        icon: <Trash2 className="h-4 w-4" />,
        variant: "destructive" as const,
      }
    );

    return actions;
  };

  const getRowClassName = (item: Item) => {
    const isLow =
      item.stockQuantity <= item.minStockLevel && item.minStockLevel > 0;
    if (isLow) {
      return "bg-[#fb8b24]/5 border-l-2 border-[#fb8b24]/70";
    }
    return "hover:border-l-2 hover:border-[#0f4c5c]/60";
  };

  // Empty state
  if (!isLoading && items.length === 0) {
    return (
      <>
        <ModuleHeader
          title="All Items"
          search={{
            placeholder: "Search in Items",
            value: search,
            onChange: setSearch,
            shortcut: "/",
          }}
          filters={[categoryOptions, brandOptions, manufacturerOptions, statusOptions]}
          actions={actions}
          breadcrumbs={breadcrumbs}
        />
        <div className="px-4 py-4 sm:p-6">
          <EmptyState
            icon={<Box className="h-16 w-16 text-[#5f0f40]" />}
            title="Create standalone items and services that you buy and sell"
            description="Add products to your inventory catalog to start managing your stock."
            primaryAction={{
              label: "New Item",
              onClick: () => router.push("/items/new"),
              icon: <Plus className="h-4 w-4" />,
            }}
            secondaryAction={{
              label: "Import Items",
              onClick: () => console.log("Import items"),
              icon: <Upload className="h-4 w-4" />,
              variant: "outline",
            }}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <ModuleHeader
        title="All Inventory Items"
        search={{
          placeholder: "Search in Items",
          value: search,
          onChange: setSearch,
          shortcut: "/",
        }}
        filters={[categoryOptions, brandOptions, manufacturerOptions, statusOptions]}
        viewOptions={{
          current: view,
          options: ["list", "grid"],
          onChange: (next) => setView(next as "list" | "grid"),
        }}
        actions={actions}
        breadcrumbs={breadcrumbs}
        stats={[
          {
            label: "Total Items",
            value: inventoryItems.length,
            icon: <Box className="h-4 w-4 text-primary" />,
          },
          {
            label: "Low Stock",
            value: inventoryItems.filter(
              (item) => item.stockQuantity <= item.minStockLevel
            ).length,
            icon: <AlertTriangle className="h-4 w-4 text-[#fb8b24]" />,
          },
        ]}
      />
      <div className="px-4 py-4 sm:p-6">
        {view === "list" ? (
          <DataTable
            columns={columns}
            data={inventoryItems}
            isLoading={isLoading}
            onRowClick={(row) => router.push(`/items/${row.id}`)}
            sorting={{
              column: sortBy || "name",
              direction: sortOrder,
              onSort: (col, dir) => {
                setSortBy(col as any);
                setSortOrder(dir);
              },
            }}
            pagination={{
              page,
              pageSize: limit,
              total,
              totalPages,
              onPageChange: goToPage,
            }}
            rowActions={getRowActions}
            rowClassName={getRowClassName}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {inventoryItems.map((item) => {
              const isLow =
                item.stockQuantity <= item.minStockLevel && item.minStockLevel > 0;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col rounded-lg border bg-card/70 p-4 shadow-sm transition-colors",
                    isLow
                      ? "border-[#fb8b24]/60 bg-[#fb8b24]/5"
                      : "border-border hover:border-[#0f4c5c]/40 hover:bg-[#0f4c5c]/5"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground line-clamp-2">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        SKU: <span className="font-mono">{item.sku}</span>
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium",
                        item.status === "ACTIVE" && "bg-success/10 text-success",
                        item.status === "INACTIVE" && "bg-muted text-muted-foreground",
                        item.status === "DISCONTINUED" && "bg-warning/10 text-warning",
                        item.status === "EXPIRED" && "bg-error/10 text-error"
                      )}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {item.categoryRelation?.name ||
                        item.category.replace("_", " ").toLowerCase()}
                    </span>
                    {item.brand?.name && (
                      <>
                        <span>•</span>
                        <span>{item.brand.name}</span>
                      </>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">On hand</p>
                      <p
                        className={cn(
                          "text-lg font-semibold",
                          isLow && "text-warning"
                        )}
                      >
                        {item.stockQuantity}
                        {item.minStockLevel > 0 && (
                          <span className="ml-1 text-[11px] text-muted-foreground">
                            / min {item.minStockLevel}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Unit price</p>
                      <p className="text-lg font-semibold">
                        ${Number(item.unitPrice).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="flex-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:border-[#5f0f40] hover:bg-[#5f0f40]/5 transition-colors"
                      onClick={() => router.push(`/items/${item.id}`)}
                    >
                      View
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:bg-primary/10 transition-colors"
                      onClick={() => router.push(`/items/${item.id}/edit`)}
                    >
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

