/**
 * VendorsList Component
 * Main component for displaying vendors list
 * Similar structure to ItemsList
 */

"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, Download, Edit, Trash2, Eye, Store } from "lucide-react";
import { useSuppliers } from "../hooks/useSuppliers";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import { cn } from "@/lib/utils";
import type { Supplier } from "@/services/supplierService";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";

/**
 * VendorsList component
 * Displays list of vendors with search, filters, and actions
 */
export default function VendorsList() {
  const router = useRouter();
  const {
    suppliers,
    total,
    page,
    limit,
    totalPages,
    isLoading,
    search,
    setSearch,
    status,
    setStatus,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    goToPage,
    setLimit,
  } = useSuppliers({ autoFetch: true });

  // Filter configurations
  const statusOptions: FilterConfig<"ACTIVE" | "INACTIVE" | "SUSPENDED" | "ALL"> = {
    label: "Status",
    key: "status",
    value: status,
    defaultValue: "ALL",
    options: [
      { label: "All Status", value: "ALL" },
      { label: "Active", value: "ACTIVE" },
      { label: "Inactive", value: "INACTIVE" },
      { label: "Suspended", value: "SUSPENDED" },
    ],
    onChange: (value) => setStatus(value),
    onClear: () => setStatus("ALL"),
  };

  // Action buttons
  const actions: ActionButton[] = useMemo(
    () => [
      {
        label: "New Vendor",
        onClick: () => router.push("/purchases/vendors/new"),
        variant: "primary",
        icon: <Plus className="h-4 w-4" />,
      },
      {
        label: "Import",
        onClick: () => console.log("Import vendors"),
        variant: "outline",
        icon: <Upload className="h-4 w-4" />,
      },
      {
        label: "Export",
        onClick: () => console.log("Export vendors"),
        variant: "outline",
        icon: <Download className="h-4 w-4" />,
      },
    ],
    [router]
  );

  // Breadcrumbs
  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Purchases", href: "/purchases" },
    { label: "Vendors" },
  ];

  // Table columns
  const columns: ColumnDef<Supplier>[] = useMemo(
    () => [
      {
        id: "displayName",
        header: "Vendor",
        accessorKey: "displayName",
        sortable: true,
        cell: (row) => (
          <div>
            <div className="font-medium text-foreground">{row.displayName}</div>
            {row.companyName && (
              <div className="text-xs text-muted-foreground">{row.companyName}</div>
            )}
          </div>
        ),
      },
      {
        id: "contact",
        header: "Contact",
        accessorKey: "email",
        sortable: false,
        cell: (row) => (
          <div className="text-sm">
            {row.email && (
              <div className="text-foreground">{row.email}</div>
            )}
            {(row.workPhone || row.mobilePhone) && (
              <div className="text-xs text-muted-foreground">
                {row.workPhone || row.mobilePhone}
              </div>
            )}
          </div>
        ),
      },
      {
        id: "currency",
        header: "Currency",
        accessorKey: "currency",
        sortable: true,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.currency || "USD"}
          </span>
        ),
      },
      {
        id: "paymentTerms",
        header: "Payment Terms",
        accessorKey: "paymentTerms",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.paymentTerms || "-"}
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
              row.status === "SUSPENDED" && "bg-warning/10 text-warning"
            )}
          >
            {row.status}
          </span>
        ),
      },
    ],
    []
  );

  // Row actions
  const getRowActions = (supplier: Supplier) => [
    {
      label: "View",
      onClick: () => router.push(`/purchases/vendors/${supplier.id}`),
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: "Edit",
      onClick: () => router.push(`/purchases/vendors/${supplier.id}/edit`),
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: "Delete",
      onClick: () => {
        if (confirm(`Are you sure you want to delete "${supplier.displayName}"?`)) {
          console.log("Delete supplier:", supplier.id);
          // TODO: Implement delete
        }
      },
      icon: <Trash2 className="h-4 w-4" />,
      variant: "destructive" as const,
    },
  ];

  // Empty state
  if (!isLoading && suppliers.length === 0) {
    return (
      <>
        <ModuleHeader
          title="All Vendors"
          search={{
            placeholder: "Search in Vendors",
            value: search,
            onChange: setSearch,
            shortcut: "/",
          }}
          filters={[statusOptions]}
          actions={actions}
          breadcrumbs={breadcrumbs}
        />
        <div className="p-6">
          <EmptyState
            icon={<Store className="h-16 w-16 text-muted-foreground" />}
            title="No vendors yet"
            description="Add your first vendor to start managing purchase transactions."
            primaryAction={{
              label: "New Vendor",
              onClick: () => router.push("/purchases/vendors/new"),
              icon: <Plus className="h-4 w-4" />,
            }}
            secondaryAction={{
              label: "Import Vendors",
              onClick: () => console.log("Import vendors"),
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
        title="All Vendors"
        search={{
          placeholder: "Search in Vendors",
          value: search,
          onChange: setSearch,
          shortcut: "/",
        }}
        filters={[statusOptions]}
        actions={actions}
        breadcrumbs={breadcrumbs}
        stats={[
          {
            label: "Total Vendors",
            value: total,
          },
          {
            label: "Active",
            value: suppliers.filter((s) => s.status === "ACTIVE").length,
          },
        ]}
      />
      <div className="p-6">
        <DataTable
          columns={columns}
          data={suppliers}
          isLoading={isLoading}
          pagination={{
            page,
            pageSize: limit,
            total,
            totalPages,
            onPageChange: goToPage,
            onPageSizeChange: setLimit,
          }}
          sorting={{
            column: sortBy || "displayName",
            direction: sortOrder,
            onSort: (col, dir) => {
              setSortBy(col as any);
              setSortOrder(dir);
            },
          }}
          rowActions={getRowActions}
        />
      </div>
    </>
  );
}




