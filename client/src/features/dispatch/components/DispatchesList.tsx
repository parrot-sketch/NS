/**
 * Dispatches List Component
 * Clean, minimal list view for dispatches
 */

"use client";

import { useMemo, useState, useEffect } from "react";
import type { ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Eye, Edit, Trash2, Package, Truck, CheckCircle, Copy, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDispatches } from "../hooks/useDispatches";
import { dispatchService } from "@/services/dispatchService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import Button from "@/components/ui/Button";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";
import type { Dispatch } from "@/services/dispatchService";

const DISPATCH_STATUSES = [
  { value: "ALL", label: "All Statuses" },
  { value: "PREPARING", label: "Preparing" },
  { value: "PACKED", label: "Packed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "IN_TRANSIT", label: "In Transit" },
  { value: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "FAILED", label: "Failed" },
  { value: "RETURNED", label: "Returned" },
];

const STATUS_COLORS: Record<string, string> = {
  PREPARING: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  PACKED: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  SHIPPED: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  IN_TRANSIT: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  OUT_FOR_DELIVERY: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  DELIVERED: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  FAILED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  RETURNED: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
};

export default function DispatchesList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  
  // Read initial values from URL query parameters
  const dateFrom = searchParams.get("dateFrom") || undefined;
  const dateTo = searchParams.get("dateTo") || undefined;
  
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const params = useMemo(
    () => ({
      page,
      limit,
      search: search || undefined,
      status: status || undefined,
      dateFrom,
      dateTo,
      sortBy: "dispatchDate" as const,
      sortOrder: "desc" as const,
    }),
    [page, limit, search, status, dateFrom, dateTo]
  );

  const { data, isLoading, error } = useDispatches(params);

  const dispatches = useMemo(() => {
    if (!data) return [];
    return data.items || [];
  }, [data]);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dispatchService.deleteDispatch(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["dispatches"],
        refetchType: "active",
      });
    },
  });

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this dispatch?")) {
      try {
        await deleteMutation.mutateAsync(id);
      } catch (error) {
        console.error("Failed to delete dispatch:", error);
      }
    }
  };

  const statusOptions: FilterConfig<string | "ALL"> = {
    key: "status",
    label: "Status",
    value: status || "ALL",
    options: DISPATCH_STATUSES,
    onChange: (value) => {
      if (value === "ALL") {
        setStatus(undefined);
      } else {
        setStatus(value);
      }
    },
    onClear: () => setStatus(undefined),
    defaultValue: "ALL",
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Dispatch", href: "/dispatch" },
  ];

  const actionButtons: ActionButton[] = useMemo(() => [
    {
      label: "New Dispatch",
      icon: isClient ? Plus : undefined,
      onClick: () => router.push("/dispatch/new"),
      variant: "default",
    },
  ], [router, isClient]);

  const columns: ColumnDef<Dispatch>[] = [
    {
      accessorKey: "dispatchNumber",
      header: "Dispatch #",
      cell: (row) => (
        <span className="font-medium">{row.dispatchNumber}</span>
      ),
    },
    {
      accessorKey: "salesOrderNumber",
      header: "Sales Order",
      cell: (row) => (
        <button
          onClick={() => router.push(`/sales/orders/${row.salesOrderId}`)}
          className="text-primary hover:underline"
        >
          {row.salesOrderNumber}
        </button>
      ),
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: (row) => (
        <span className="text-muted-foreground">{row.customerName}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (row) => {
        const statusValue = row.status;
        return (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
              STATUS_COLORS[statusValue] || STATUS_COLORS.PREPARING
            )}
          >
            {DISPATCH_STATUSES.find((s) => s.value === statusValue)?.label || statusValue}
          </span>
        );
      },
    },
    {
      accessorKey: "carrier",
      header: "Carrier",
      cell: (row) => (
        <span className="text-muted-foreground">{row.carrier || "-"}</span>
      ),
    },
    {
      accessorKey: "trackingNumber",
      header: "Tracking",
      cell: (row) => (
        <span className="text-muted-foreground font-mono text-xs">
          {row.trackingNumber || "-"}
        </span>
      ),
    },
    {
      accessorKey: "dispatchDate",
      header: "Dispatch Date",
      cell: (row) => {
        const date = row.dispatchDate ? new Date(row.dispatchDate) : null;
        return (
          <span className="text-muted-foreground">
            {date ? date.toLocaleDateString() : "-"}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
    },
  ];

  // Row actions - Contextual actions based on dispatch status
  const getRowActions = useMemo(() => (dispatch: Dispatch) => {
    if (!isClient) return [];
    
    const actions: {
      label: string;
      onClick: () => void;
      icon: ReactNode;
      variant?: "default" | "destructive";
    }[] = [
      {
        label: "View Details",
        onClick: () => router.push(`/dispatch/${dispatch.id}`),
        icon: <Eye className="h-4 w-4" />,
      },
    ];

    // Add edit action for preparing/packed status
    if (dispatch.status === "PREPARING" || dispatch.status === "PACKED") {
      actions.push({
        label: "Edit",
        onClick: () => router.push(`/dispatch/${dispatch.id}/edit`),
        icon: <Edit className="h-4 w-4" />,
      });
    }

    // Add status update actions
    if (dispatch.status === "PREPARING" || dispatch.status === "PACKED") {
      actions.push({
        label: "Mark as Shipped",
        onClick: () => {
          // TODO: Implement status update
          console.log("Mark as shipped:", dispatch.id);
        },
        icon: <Truck className="h-4 w-4" />,
      });
    }

    if (dispatch.status === "SHIPPED" || dispatch.status === "IN_TRANSIT" || dispatch.status === "OUT_FOR_DELIVERY") {
      actions.push({
        label: "Mark as Delivered",
        onClick: () => {
          // TODO: Implement status update
          console.log("Mark as delivered:", dispatch.id);
        },
        icon: <CheckCircle className="h-4 w-4" />,
      });
    }

    // Add workflow actions
    if (dispatch.salesOrderId) {
      actions.push({
        label: "View Sales Order",
        onClick: () => router.push(`/sales/orders/${dispatch.salesOrderId}`),
        icon: <FileText className="h-4 w-4" />,
      });
    }

    // Add utility actions
    actions.push(
      {
        label: "Duplicate",
        onClick: () => router.push(`/dispatch/new?duplicate=${dispatch.id}`),
        icon: <Copy className="h-4 w-4" />,
      },
      {
        label: "Delete",
        onClick: () => handleDelete(dispatch.id),
        icon: <Trash2 className="h-4 w-4" />,
        variant: "destructive" as const,
      }
    );

    return actions;
  }, [router, isClient]);

  if (error) {
    return (
      <div className="p-6">
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          Error loading dispatches: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Dispatches"
        description="Manage order dispatches and deliveries"
        breadcrumbs={breadcrumbs}
        actionButtons={actionButtons}
        filters={[statusOptions]}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search dispatches...",
        }}
      />

      {isLoading ? (
        <div className="flex items-center justify-center p-8">
          <div className="text-muted-foreground">Loading dispatches...</div>
        </div>
      ) : dispatches.length === 0 ? (
        <EmptyState
          icon={isClient ? <Package className="h-16 w-16 text-muted-foreground" /> : undefined}
          title="No dispatches found"
          description="Get started by creating your first dispatch"
          primaryAction={{
            label: "Create Dispatch",
            onClick: () => router.push("/dispatch/new"),
            icon: isClient ? <Plus className="h-4 w-4" /> : undefined,
          }}
        />
      ) : (
        <DataTable
          data={dispatches}
          columns={columns}
          rowActions={getRowActions}
          pagination={{
            page,
            pageSize: limit,
            total: data?.total || 0,
            totalPages: data?.totalPages || 0,
            onPageChange: setPage,
          }}
        />
      )}
    </div>
  );
}

