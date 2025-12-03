/**
 * CustomersList Component
 * Main component for displaying customers list
 * Similar structure to VendorsList
 */

"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, Download, Edit, Trash2, Eye, Users } from "lucide-react";
import { useCustomers } from "../hooks/useCustomers";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import { cn } from "@/lib/utils";
import type { Customer } from "@/services/customerService";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";

/**
 * CustomersList component
 * Displays list of customers with search, filters, and actions
 */
export default function CustomersList() {
  const router = useRouter();
  const {
    customers,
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
  } = useCustomers({ autoFetch: true });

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
        label: "New Customer",
        onClick: () => router.push("/sales/customers/new"),
        variant: "primary",
        icon: <Plus className="h-4 w-4" />,
      },
      {
        label: "Import",
        onClick: () => console.log("Import customers"),
        variant: "outline",
        icon: <Upload className="h-4 w-4" />,
      },
      {
        label: "Export",
        onClick: () => console.log("Export customers"),
        variant: "outline",
        icon: <Download className="h-4 w-4" />,
      },
    ],
    [router]
  );

  // Breadcrumbs
  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Customers" },
  ];

  // Table columns
  const columns: ColumnDef<Customer>[] = useMemo(
    () => [
      {
        id: "displayName",
        header: "Customer",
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
  const getRowActions = (customer: Customer) => [
    {
      label: "View",
      onClick: () => router.push(`/sales/customers/${customer.id}`),
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: "Edit",
      onClick: () => router.push(`/sales/customers/${customer.id}/edit`),
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: "Delete",
      onClick: () => {
        if (confirm(`Are you sure you want to delete "${customer.displayName}"?`)) {
          console.log("Delete customer:", customer.id);
          // TODO: Implement delete
        }
      },
      icon: <Trash2 className="h-4 w-4" />,
      variant: "destructive" as const,
    },
  ];

  // Empty state
  if (!isLoading && customers.length === 0) {
    return (
      <>
        <ModuleHeader
          title="All Customers"
          search={{
            placeholder: "Search in Customers",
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
            icon={<Users className="h-16 w-16 text-muted-foreground" />}
            title="No customers yet"
            description="Add your first customer to start managing sales transactions."
            primaryAction={{
              label: "New Customer",
              onClick: () => router.push("/sales/customers/new"),
              icon: <Plus className="h-4 w-4" />,
            }}
            secondaryAction={{
              label: "Import Customers",
              onClick: () => console.log("Import customers"),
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
        title="All Customers"
        search={{
          placeholder: "Search in Customers",
          value: search,
          onChange: setSearch,
          shortcut: "/",
        }}
        filters={[statusOptions]}
        actions={actions}
        breadcrumbs={breadcrumbs}
        stats={[
          {
            label: "Total Customers",
            value: total,
          },
          {
            label: "Active",
            value: customers.filter((c) => c.status === "ACTIVE").length,
          },
        ]}
      />
      <div className="p-6">
        <DataTable
          columns={columns}
          data={customers}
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



