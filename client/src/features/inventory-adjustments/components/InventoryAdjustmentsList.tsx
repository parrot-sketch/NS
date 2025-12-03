/**
 * Inventory Adjustments List Component
 * Clean, minimal list view for inventory adjustments
 */

"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Eye, Edit, Trash2, Package, ArrowUp, ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useInventoryAdjustments } from "../hooks/useInventoryAdjustments";
import { inventoryAdjustmentService } from "@/services/inventoryAdjustmentService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";
import type { InventoryAdjustmentResponse } from "@/services/inventoryAdjustmentService";

export default function InventoryAdjustmentsList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const params = useMemo(
    () => ({
      page,
      limit,
      search: search || undefined,
      sortBy: "adjustmentDate",
      sortOrder: "desc" as const,
    }),
    [page, limit, search]
  );

  const { data, isLoading, error } = useInventoryAdjustments(params);

  const adjustments = useMemo(() => {
    if (!data) return [];
    // Backend returns { items: [], total, page, limit, totalPages }
    return data.items || [];
  }, [data]);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => inventoryAdjustmentService.deleteAdjustment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["inventory-adjustments"],
        refetchType: "active",
      });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this adjustment? This will reverse the stock changes.")) {
      try {
        await deleteMutation.mutateAsync(id);
      } catch (error) {
        console.error("Failed to delete adjustment:", error);
      }
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Inventory", href: "/inventory" },
    { label: "Adjustments", href: "/inventory/adjustments" },
  ];

  const actionButtons: ActionButton[] = useMemo(() => [
    {
      label: "New Adjustment",
      icon: isClient ? Plus : undefined,
      onClick: () => router.push("/inventory/adjustments/new"),
      variant: "default",
    },
  ], [router, isClient]);

  const columns: ColumnDef<InventoryAdjustmentResponse>[] = [
    {
      accessorKey: "adjustmentNumber",
      header: "Adjustment #",
      cell: (row) => (
        <span className="font-medium">{row.adjustmentNumber}</span>
      ),
    },
    {
      accessorKey: "adjustmentDate",
      header: "Date",
      cell: (row) => {
        const date = row.adjustmentDate ? new Date(row.adjustmentDate) : null;
        return (
          <span className="text-muted-foreground">
            {date ? date.toLocaleDateString() : "-"}
          </span>
        );
      },
    },
    {
      accessorKey: "items",
      header: "Items",
      cell: (row) => (
        <span className="text-muted-foreground">
          {row.items?.length || 0} item(s)
        </span>
      ),
    },
    {
      id: "quantityChange",
      header: "Net Change",
      cell: (row) => {
        const netChange = row.items?.reduce(
          (sum, item) => sum + item.quantityChange,
          0
        ) || 0;
        const isPositive = netChange > 0;
        return (
          <div className="flex items-center gap-1">
            {isPositive ? (
              <ArrowUp className="h-4 w-4 text-success-600" />
            ) : (
              <ArrowDown className="h-4 w-4 text-error-600" />
            )}
            <span className={cn(
              "font-medium",
              isPositive ? "text-success-600" : "text-error-600"
            )}>
              {isPositive ? "+" : ""}{netChange}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: (row) => (
        <span className="text-muted-foreground">
          {row.reason || "-"}
        </span>
      ),
    },
    {
      accessorKey: "createdByName",
      header: "Created By",
      cell: (row) => (
        <span className="text-muted-foreground">
          {row.createdByName || "-"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (row) => (
        isClient ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push(`/inventory/adjustments/${row.id}`)}
              className="text-muted-foreground hover:text-foreground"
              title="View"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              onClick={() => router.push(`/inventory/adjustments/${row.id}/edit`)}
              className="text-muted-foreground hover:text-foreground"
              title="Edit"
            >
              <Edit className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleDelete(row.id)}
              className="text-muted-foreground hover:text-destructive"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ) : null
      ),
    },
  ];

  if (error) {
    return (
      <div className="p-6">
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          Error loading adjustments: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Inventory Adjustments"
        description="Adjust inventory quantities to correct discrepancies"
        breadcrumbs={breadcrumbs}
        actionButtons={actionButtons}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search adjustments...",
        }}
      />

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : adjustments.length === 0 ? (
        <EmptyState
          icon={isClient ? <Package className="h-12 w-12 text-muted-foreground" /> : undefined}
          title="No adjustments found"
          description="Get started by creating your first inventory adjustment"
          primaryAction={{
            label: "Create Adjustment",
            onClick: () => router.push("/inventory/adjustments/new"),
            icon: isClient ? <Plus className="h-4 w-4" /> : undefined,
          }}
        />
      ) : (
        <DataTable
          data={adjustments}
          columns={columns}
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

