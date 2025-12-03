/**
 * Purchase Receives List Component
 * Displays list of purchase receives with filtering and actions
 */

"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Eye, Edit, Trash2, FileCheck } from "lucide-react";
import { useReceives } from "../hooks/useReceives";
import { receiveService, ReceiveStatus, type PurchaseReceive } from "@/services/receiveService";
import ModuleHeader from "@/components/layout/ModuleHeader";
import DataTable from "@/components/data-display/DataTable";
import type { ColumnDef } from "@/components/data-display/DataTable";
import Button from "@/components/ui/Button";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: ReceiveStatus.PENDING, label: "Pending" },
  { value: ReceiveStatus.COMPLETED, label: "Completed" },
  { value: ReceiveStatus.CANCELLED, label: "Cancelled" },
];

export default function ReceivesList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ReceiveStatus | "ALL">("ALL");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const { receives, isLoading, error, refetch } = useReceives({
    params: {
      page,
      limit,
      search: search || undefined,
      status: status !== "ALL" ? status : undefined,
      sortBy: "receiveDate",
      sortOrder: "desc",
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await receiveService.deleteReceive(id);
    },
    onMutate: async (id) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["purchase-receives"] });

      // Snapshot previous value
      const previousReceives = queryClient.getQueryData(["purchase-receives"]);

      // Optimistically remove from list
      queryClient.setQueryData(["purchase-receives"], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          items: old.items?.filter((receive: PurchaseReceive) => receive.id !== id) || [],
          total: old.total - 1,
        };
      });

      return { previousReceives };
    },
    onError: (err, id, context) => {
      // Rollback on error
      if (context?.previousReceives) {
        queryClient.setQueryData(["purchase-receives"], context.previousReceives);
      }
      toast.error("Failed to delete receive", {
        description: err.message || "An error occurred",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-receives"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] }); // Refresh orders (status may have changed)
      queryClient.invalidateQueries({ queryKey: ["items"] }); // Refresh inventory
      toast.success("Receive deleted successfully");
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this receive? This will reverse inventory updates.")) {
      deleteMutation.mutate(id);
    }
  };

  const columns: ColumnDef<PurchaseReceive>[] = [
    {
      accessorKey: "receiveNumber",
      header: "Receive #",
      cell: (row) => (
        <span className="font-medium text-primary">{row.receiveNumber}</span>
      ),
    },
    {
      accessorKey: "order",
      header: "Purchase Order",
      cell: (row) => (
        <div>
          <div className="font-medium">{row.order?.orderNumber || "N/A"}</div>
          {row.order && (
            <div className="text-xs text-muted-foreground">{row.order.status}</div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "receiveDate",
      header: "Receive Date",
      cell: (row) => {
        const date = new Date(row.receiveDate);
        return format(date, "MMM dd, yyyy");
      },
    },
    {
      accessorKey: "items",
      header: "Items",
      cell: (row) => (
        <span className="text-sm">{row.items.length} item(s)</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (row) => {
        const status = row.status;
        const statusColors = {
          [ReceiveStatus.PENDING]: "bg-yellow-100 text-yellow-800",
          [ReceiveStatus.COMPLETED]: "bg-green-100 text-green-800",
          [ReceiveStatus.CANCELLED]: "bg-red-100 text-red-800",
        };
        return (
          <span
            className={cn(
              "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium",
              statusColors[status] || "bg-gray-100 text-gray-800"
            )}
          >
            {status}
          </span>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: (row) => {
        const date = new Date(row.createdAt);
        return format(date, "MMM dd, yyyy");
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: (row) => (
        isClient ? (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/purchases/receives/${row.id}`)}
              className="h-8 w-8 p-0"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete(row.id)}
              className="h-8 w-8 p-0 text-error hover:text-error"
              disabled={deleteMutation.isPending}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ) : null
      ),
    },
  ];

  const actions = useMemo(() => [
    {
      label: "New Receive",
      onClick: () => router.push("/purchases/receives/new"),
      variant: "primary" as const,
      icon: isClient ? Plus : undefined,
    },
  ], [router, isClient]);

  const filters = [
    {
      key: "status",
      label: "Status",
      type: "select" as const,
      options: STATUS_OPTIONS,
      value: status,
      onChange: (value: string) => setStatus(value as ReceiveStatus | "ALL"),
      defaultValue: "ALL",
    },
  ];

  const stats = receives
    ? [
        {
          label: "Total Receives",
          value: receives.total.toString(),
        },
        {
          label: "Completed",
          value: receives.items.filter((r) => r.status === ReceiveStatus.COMPLETED).length.toString(),
        },
        {
          label: "Pending",
          value: receives.items.filter((r) => r.status === ReceiveStatus.PENDING).length.toString(),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Purchase Receives"
        description="Track goods received from purchase orders"
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search receives...",
        }}
        filters={filters}
        actions={actions}
        stats={stats}
      />

      <DataTable
        data={receives?.items || []}
        columns={columns}
        isLoading={isLoading}
        error={error}
        pagination={
          receives
            ? {
                page,
                pageSize: limit,
                total: receives.total,
                totalPages: receives.totalPages,
                onPageChange: setPage,
                onPageSizeChange: setLimit,
              }
            : undefined
        }
        emptyMessage="No purchase receives found. Create your first receive to get started."
      />
    </div>
  );
}

