/**
 * Purchase Orders List Component
 * Clean, minimal list view for purchase orders
 */

"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, Eye, Edit, Trash2, Package, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useOrders } from "../hooks/useOrders";
import { orderService, type OrderStatus } from "@/services/orderService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import ModuleHeader from "@/components/layout/ModuleHeader";
import DataTable from "@/components/data-display/DataTable";
import EmptyState from "@/components/data-display/EmptyState";
import Button from "@/components/ui/Button";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig } from "@/components/layout/types";
import type { Order } from "@/services/orderService";

const ORDER_STATUSES: Array<{ value: OrderStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "ORDERED", label: "Ordered" },
  { value: "IN_TRANSIT", label: "In Transit" },
  { value: "RECEIVED", label: "Received" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  APPROVED: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  ORDERED: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  IN_TRANSIT: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  RECEIVED: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  CANCELLED: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function OrdersList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<OrderStatus | undefined>(undefined);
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
      sortBy: "createdAt" as const,
      sortOrder: "desc" as const,
    }),
    [page, limit, search, status]
  );

  const { orders, isLoading, error } = useOrders({
    params,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => orderService.deleteOrder(id),
    // Optimistic update: Remove from list immediately
    onMutate: async (orderId) => {
      await queryClient.cancelQueries({ queryKey: ["orders"] });
      
      // Get current orders list
      const previousOrders = queryClient.getQueryData<any>(["orders", params]);
      
      if (previousOrders) {
        // Optimistically remove order from list
        queryClient.setQueryData(["orders", params], {
          ...previousOrders,
          items: previousOrders.items.filter((order: Order) => order.id !== orderId),
          total: Math.max(0, (previousOrders.total || 0) - 1),
        });
      }

      return { previousOrders };
    },
    onError: (err, orderId, context) => {
      // Rollback on error
      if (context?.previousOrders) {
        queryClient.setQueryData(["orders", params], context.previousOrders);
      }
    },
    onSuccess: () => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({ 
        queryKey: ["orders"],
        refetchType: "active",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this purchase order?")) {
      try {
        await deleteMutation.mutateAsync(id);
      } catch (error) {
        console.error("Failed to delete order:", error);
      }
    }
  };

  const statusOptions: FilterConfig<OrderStatus | "ALL"> = {
    key: "status",
    label: "Status",
    value: status || "ALL",
    options: ORDER_STATUSES,
    onChange: (value) => {
      if (value === "ALL") {
        setStatus(undefined);
      } else {
        setStatus(value as OrderStatus);
      }
    },
    onClear: () => setStatus(undefined),
  };

  const columns: ColumnDef<Order>[] = useMemo(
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
        id: "supplier",
        header: "Supplier",
        accessorKey: "supplier",
        sortable: false,
        cell: (row) => (
          <span className="text-sm">
            {row.supplier?.displayName || row.supplier?.companyName || "-"}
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
        id: "expectedDeliveryDate",
        header: "Expected Delivery",
        accessorKey: "expectedDeliveryDate",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.expectedDeliveryDate
              ? new Date(row.expectedDeliveryDate).toLocaleDateString()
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
        cell: (row) => {
          const canReceive = row.status !== "CANCELLED" && row.status !== "RECEIVED";
          return (
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                  STATUS_COLORS[row.status]
                )}
              >
                {row.status.replace("_", " ")}
              </span>
              {canReceive && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/purchases/receives/new?orderId=${row.id}`);
                  }}
                  title="Receive Stock"
                  className="h-6 px-2"
                >
                  <Package className="h-3 w-3" />
                </Button>
              )}
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "",
        sortable: false,
        cell: (row) => (
          isClient ? (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/purchases/orders/${row.id}`)}
                title="View Details"
              >
                <Eye className="h-4 w-4" />
              </Button>
              {row.status === "PENDING" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push(`/purchases/orders/${row.id}/edit`)}
                  title="Edit"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(row.id)}
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ) : null
        ),
      },
    ],
    [router, deleteMutation.isPending, isClient]
  );

  const stats = useMemo(() => {
    if (!orders) return [];
    return [
      {
        label: "Total Orders",
        value: orders.total.toString(),
      },
      {
        label: "Pending",
        value: orders.items.filter((o) => o.status === "PENDING").length.toString(),
      },
      {
        label: "In Transit",
        value: orders.items.filter((o) => o.status === "IN_TRANSIT").length.toString(),
      },
    ];
  }, [orders]);

  const breadcrumbs = [
    { label: "Purchases", href: "/purchases" },
    { label: "Purchase Orders" },
  ];

  const primaryActions = useMemo(() => {
    return [{
      label: "Create Order",
      onClick: () => router.push("/purchases/orders/new"),
      variant: "primary" as const,
      icon: isClient ? Plus : undefined,
    }];
  }, [router, isClient]);

  if (error) {
    return (
      <div className="p-6">
        <div className="text-error">Error loading purchase orders: {error.message}</div>
      </div>
    );
  }

  return (
    <>
      <ModuleHeader
        title="Purchase Orders"
        subtitle="Manage purchase orders and track orders from vendors"
        breadcrumbs={breadcrumbs}
        primaryActions={primaryActions}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search by order number or supplier...",
        }}
        filters={[statusOptions]}
        stats={stats}
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading purchase orders...</div>
        </div>
      ) : orders && orders.items.length > 0 ? (
        <DataTable
          data={orders.items}
          columns={columns}
          pagination={{
            page,
            pageSize: limit,
            total: orders.total,
            totalPages: orders.totalPages,
            onPageChange: setPage,
          }}
        />
      ) : (
        <EmptyState
          title="No purchase orders"
          description="Get started by creating your first purchase order"
          primaryAction={{
            label: "Create Purchase Order",
            onClick: () => router.push("/purchases/orders/new"),
          }}
        />
      )}
    </>
  );
}

