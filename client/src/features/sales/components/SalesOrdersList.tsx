/**
 * Sales Orders List Component
 * Clean, minimal list view for sales orders
 */

"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Eye, Edit, Trash2, ClipboardList, FileText, Truck, CheckCircle, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSalesOrders } from "../hooks/useSalesOrders";
import { salesOrderService, type SalesOrderStatus } from "@/services/salesOrderService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import Button from "@/components/ui/Button";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";
import type { SalesOrder } from "@/services/salesOrderService";

const SALES_ORDER_STATUSES: Array<{ value: SalesOrderStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_COLORS: Record<SalesOrderStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  PENDING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  CONFIRMED: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  IN_PROGRESS: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  SHIPPED: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  DELIVERED: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  CANCELLED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

export default function SalesOrdersList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  
  // Read initial values from URL query parameters
  const statusFromUrl = searchParams.get("status") as SalesOrderStatus | null;
  const orderDateFrom = searchParams.get("orderDateFrom") || undefined;
  const orderDateTo = searchParams.get("orderDateTo") || undefined;
  
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<SalesOrderStatus | undefined>(
    statusFromUrl || undefined
  );

  // Sync status from URL on mount
  useEffect(() => {
    if (statusFromUrl) {
      setStatus(statusFromUrl);
    }
  }, [statusFromUrl]);

  const params = useMemo(
    () => ({
      page,
      limit,
      search: search || undefined,
      status: status || undefined,
      orderDateFrom,
      orderDateTo,
      sortBy: "createdAt" as const,
      sortOrder: "desc" as const,
    }),
    [page, limit, search, status, orderDateFrom, orderDateTo]
  );

  const { salesOrders, isLoading, error } = useSalesOrders({
    params,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => salesOrderService.deleteSalesOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["sales-orders"],
        refetchType: "active",
      });
    },
  });

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this sales order?")) {
      try {
        await deleteMutation.mutateAsync(id);
      } catch (error) {
        console.error("Failed to delete sales order:", error);
      }
    }
  };

  const statusOptions: FilterConfig<SalesOrderStatus | "ALL"> = {
    key: "status",
    label: "Status",
    value: status || "ALL",
    options: SALES_ORDER_STATUSES,
    onChange: (value) => {
      if (value === "ALL") {
        setStatus(undefined);
      } else {
        setStatus(value as SalesOrderStatus);
      }
    },
    onClear: () => setStatus(undefined),
  };

  const actions: ActionButton[] = useMemo(
    () => [
      {
        label: "New Sales Order",
        onClick: () => router.push("/sales/orders/new"),
        variant: "primary",
        icon: <Plus className="h-4 w-4" />,
      },
    ],
    [router]
  );

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Sales Orders" },
  ];

  const columns: ColumnDef<SalesOrder>[] = useMemo(
    () => [
      {
        id: "orderNumber",
        header: "Order #",
        accessorKey: "orderNumber",
        sortable: true,
        cell: (row) => (
          <span className="font-medium text-foreground">{row.orderNumber}</span>
        ),
      },
      {
        id: "customer",
        header: "Customer",
        accessorKey: "customer",
        sortable: false,
        cell: (row) => (
          <span className="text-sm">
            {row.customer?.displayName || row.customer?.companyName || "-"}
          </span>
        ),
      },
      {
        id: "orderDate",
        header: "Order Date",
        accessorKey: "orderDate",
        sortable: true,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {new Date(row.orderDate).toLocaleDateString()}
          </span>
        ),
      },
      {
        id: "expectedShipmentDate",
        header: "Expected Shipment",
        accessorKey: "expectedShipmentDate",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.expectedShipmentDate
              ? new Date(row.expectedShipmentDate).toLocaleDateString()
              : "-"}
          </span>
        ),
      },
      {
        id: "totalAmount",
        header: "Total",
        accessorKey: "totalAmount",
        sortable: true,
        cell: (row) => (
          <span className="font-medium text-foreground">
            ${row.totalAmount.toFixed(2)}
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
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
              STATUS_COLORS[row.status]
            )}
          >
            {row.status.replace("_", " ")}
          </span>
        ),
      },
    ],
    []
  );

  const getRowActions = (salesOrder: SalesOrder): Array<{
    label: string;
    onClick: () => void;
    icon: React.ReactNode;
    variant?: "default" | "destructive" | "ghost" | "outline";
  }> => {
    const actions: Array<{
      label: string;
      onClick: () => void;
      icon: React.ReactNode;
      variant?: "default" | "destructive" | "ghost" | "outline";
    }> = [
      {
        label: "View Details",
        onClick: () => router.push(`/sales/orders/${salesOrder.id}`),
        icon: <Eye className="h-4 w-4" />,
      },
    ];

    // Add edit action only for DRAFT status
    if (salesOrder.status === "DRAFT") {
      actions.push({
        label: "Edit",
        onClick: () => router.push(`/sales/orders/${salesOrder.id}/edit`),
        icon: <Edit className="h-4 w-4" />,
      });
    }

    // Add workflow actions based on status
    if (salesOrder.status === "CONFIRMED" || salesOrder.status === "IN_PROGRESS") {
      actions.push(
        {
          label: "Create Invoice",
          onClick: () => router.push(`/sales/invoices/new?salesOrderId=${salesOrder.id}`),
          icon: <FileText className="h-4 w-4" />,
        },
        {
          label: "Create Dispatch",
          onClick: () => router.push(`/dispatch/new?salesOrderId=${salesOrder.id}`),
          icon: <Truck className="h-4 w-4" />,
        }
      );
    }

    // Add status-specific actions
    if (salesOrder.status === "SHIPPED") {
      actions.push({
        label: "Mark as Delivered",
        onClick: () => {
          // TODO: Implement status update
          console.log("Mark as delivered:", salesOrder.id);
        },
        icon: <CheckCircle className="h-4 w-4" />,
      });
    }

    // Add utility actions
    actions.push(
      {
        label: "Duplicate",
        onClick: () => router.push(`/sales/orders/new?duplicate=${salesOrder.id}`),
        icon: <Copy className="h-4 w-4" />,
      },
      {
        label: "Delete",
        onClick: () => handleDelete(salesOrder.id),
        icon: <Trash2 className="h-4 w-4" />,
        variant: "destructive" as const,
      }
    );

    return actions;
  };

  if (!isLoading && (!salesOrders || salesOrders.items.length === 0)) {
    return (
      <>
        <ModuleHeader
          title="All Sales Orders"
          search={{
            placeholder: "Search in Sales Orders",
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
            icon={<ClipboardList className="h-16 w-16 text-muted-foreground" />}
            title="No sales orders yet"
            description="Create your first sales order to start tracking customer orders."
            primaryAction={{
              label: "New Sales Order",
              onClick: () => router.push("/sales/orders/new"),
              icon: <Plus className="h-4 w-4" />,
            }}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <ModuleHeader
        title="All Sales Orders"
        search={{
          placeholder: "Search in Sales Orders",
          value: search,
          onChange: setSearch,
          shortcut: "/",
        }}
        filters={[statusOptions]}
        actions={actions}
        breadcrumbs={breadcrumbs}
        stats={[
          {
            label: "Total Orders",
            value: salesOrders?.total || 0,
          },
        ]}
      />
      <div className="p-6">
        <DataTable
          columns={columns}
          data={salesOrders?.items || []}
          isLoading={isLoading}
          pagination={{
            page: salesOrders?.page || page,
            pageSize: salesOrders?.limit || limit,
            total: salesOrders?.total || 0,
            totalPages: salesOrders?.totalPages || 0,
            onPageChange: setPage,
            onPageSizeChange: () => {},
          }}
          rowActions={getRowActions}
        />
      </div>
    </>
  );
}



