/**
 * Bills List Component
 * Clean, minimal list view for bills
 */

"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, Eye, Edit, Trash2, DollarSign, Copy, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBills } from "../hooks/useBills";
import { billService, type BillStatus } from "@/services/billService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import ModuleHeader from "@/components/layout/ModuleHeader";
import DataTable from "@/components/data-display/DataTable";
import EmptyState from "@/components/data-display/EmptyState";
import Button from "@/components/ui/Button";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig } from "@/components/layout/types";
import type { Bill } from "@/services/billService";

const BILL_STATUSES: Array<{ value: BillStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "PARTIALLY_PAID", label: "Partially Paid" },
  { value: "PAID", label: "Paid" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_COLORS: Record<BillStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  UNPAID: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  PARTIALLY_PAID: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  PAID: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  OVERDUE: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  CANCELLED: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function BillsList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BillStatus | undefined>(undefined);
  const [isClient, setIsClient] = useState(false);

  // Initialize search from URL query parameter
  useEffect(() => {
    const searchParam = searchParams.get("search");
    if (searchParam) {
      setSearch(searchParam);
    }
  }, [searchParams]);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const params = useMemo(
    () => ({
      page,
      limit,
      search: search || undefined,
      status: status || undefined,
      sortBy: "billDate" as const,
      sortOrder: "desc" as const,
    }),
    [page, limit, search, status]
  );

  const { bills, isLoading, error } = useBills({
    params,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => billService.deleteBill(id),
    // Optimistic update: Remove from list immediately
    onMutate: async (billId) => {
      await queryClient.cancelQueries({ queryKey: ["bills"] });
      
      // Get current bills list
      const previousBills = queryClient.getQueryData<any>(["bills", params]);
      
      if (previousBills) {
        // Optimistically remove bill from list
        queryClient.setQueryData(["bills", params], {
          ...previousBills,
          bills: previousBills.bills.filter((bill: Bill) => bill.id !== billId),
          total: Math.max(0, (previousBills.total || 0) - 1),
        });
      }

      return { previousBills };
    },
    onError: (err, billId, context) => {
      // Rollback on error
      if (context?.previousBills) {
        queryClient.setQueryData(["bills", params], context.previousBills);
      }
    },
    onSuccess: () => {
      // Invalidate to ensure consistency
      queryClient.invalidateQueries({ 
        queryKey: ["bills"],
        refetchType: "active",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
    },
  });

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this bill?")) {
      try {
        await deleteMutation.mutateAsync(id);
      } catch (error) {
        console.error("Failed to delete bill:", error);
      }
    }
  };

  const statusOptions: FilterConfig<BillStatus | "ALL"> = {
    key: "status",
    label: "Status",
    value: status || "ALL",
    options: BILL_STATUSES,
    onChange: (value) => {
      if (value === "ALL") {
        setStatus(undefined);
      } else {
        setStatus(value as BillStatus);
      }
    },
    onClear: () => setStatus(undefined),
  };

  const columns: ColumnDef<Bill>[] = useMemo(
    () => [
      {
        id: "billNumber",
        header: "Bill #",
        accessorKey: "billNumber",
        sortable: true,
        cell: (row) => (
          <button
            type="button"
            onClick={() => router.push(`/purchases/bills/${row.id}`)}
            className="font-medium text-primary hover:underline cursor-pointer"
            title="View bill details"
          >
            {row.billNumber}
          </button>
        ),
      },
      {
        id: "supplier",
        header: "Vendor",
        accessorKey: "supplier",
        sortable: false,
        cell: (row) => (
          <span className="text-sm">
            {row.supplierName || row.supplier?.displayName || row.supplier?.companyName || "-"}
          </span>
        ),
      },
      {
        id: "billDate",
        header: "Bill Date",
        accessorKey: "billDate",
        sortable: true,
        cell: (row) => (
          <span className="text-sm">
            {new Date(row.billDate).toLocaleDateString()}
          </span>
        ),
      },
      {
        id: "dueDate",
        header: "Due Date",
        accessorKey: "dueDate",
        sortable: false,
        cell: (row) => (
          <span className="text-sm">
            {row.dueDate ? new Date(row.dueDate).toLocaleDateString() : "-"}
          </span>
        ),
      },
      {
        id: "totalAmount",
        header: "Total Amount",
        accessorKey: "totalAmount",
        sortable: true,
        cell: (row) => (
          <span className="font-medium">
            ${row.totalAmount.toFixed(2)}
          </span>
        ),
      },
      {
        id: "paidAmount",
        header: "Paid",
        accessorKey: "paidAmount",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            ${row.paidAmount.toFixed(2)}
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
      {
        id: "actions",
        header: "",
        sortable: false,
        cell: (row) => {
          if (!isClient) return null;
          const actions = getRowActions(row);
          return (
            <div className="flex items-center gap-2">
              {actions.map((action, idx) => (
                <Button
                  key={idx}
                  variant={action.variant || "ghost"}
                  size="sm"
                  onClick={action.onClick}
                  title={action.label}
                >
                  {action.icon}
                </Button>
              ))}
            </div>
          );
        },
      },
    ],
    [router, deleteMutation.isPending, isClient]
  );

  // Row actions - Contextual actions based on bill status
  // Type must match DataTable's rowActions signature
  const getRowActions = useMemo(() => (bill: Bill): Array<{
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    variant?: "default" | "destructive";
  }> => {
    if (!isClient) return [];
    
    const actions: Array<{
      label: string;
      onClick: () => void;
      icon?: React.ReactNode;
      variant?: "default" | "destructive";
    }> = [
      {
        label: "View Details",
        onClick: () => router.push(`/purchases/bills/${bill.id}`),
        icon: <Eye className="h-4 w-4" />,
      },
    ];

    // Add edit action only for DRAFT status
    if (bill.status === "DRAFT") {
      actions.push({
        label: "Edit",
        onClick: () => router.push(`/purchases/bills/${bill.id}/edit`),
        icon: <Edit className="h-4 w-4" />,
      });
    }

    // Add payment actions for unpaid bills
    if (bill.status !== "PAID" && bill.status !== "CANCELLED") {
      actions.push({
        label: "Record Payment",
        onClick: () => router.push(`/purchases/payments/new?billId=${bill.id}`),
        icon: <DollarSign className="h-4 w-4" />,
      });
    }

    // Add utility actions
    actions.push(
      {
        label: "Duplicate",
        onClick: () => router.push(`/purchases/bills/new?duplicate=${bill.id}`),
        icon: <Copy className="h-4 w-4" />,
      },
      {
        label: "Delete",
        onClick: () => handleDelete(bill.id),
        icon: <Trash2 className="h-4 w-4" />,
        variant: "destructive" as const,
      }
    );

    return actions;
  }, [router, isClient]);

  const actions = useMemo(
    () => [
      {
        label: "New Bill",
        variant: "primary" as const,
        icon: isClient ? Plus : undefined,
        onClick: () => router.push("/purchases/bills/new"),
      },
    ],
    [router, isClient]
  );

  if (error) {
    return (
      <div className="p-6">
        <p className="text-sm text-destructive">Error loading bills: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Bills"
        subtitle="Manage vendor bills and accounts payable"
        primaryActions={actions}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search by bill number or vendor...",
        }}
        filters={[statusOptions]}
      />

      {isLoading && !bills ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading bills...</div>
        </div>
      ) : bills && bills.bills.length > 0 ? (
        <DataTable
          data={bills.bills}
          columns={columns}
          rowActions={getRowActions}
          pagination={{
            page,
            pageSize: limit,
            total: bills.total,
            totalPages: bills.totalPages,
            onPageChange: setPage,
          }}
        />
      ) : (
        <EmptyState
          title="No bills found"
          description="Get started by creating your first bill"
          primaryAction={{
            label: "Create Bill",
            onClick: () => router.push("/purchases/bills/new"),
          }}
        />
      )}
    </div>
  );
}

