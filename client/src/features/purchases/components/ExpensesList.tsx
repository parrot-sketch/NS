/**
 * Expenses List Component
 * Clean, minimal list view for operating expenses
 */

"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Eye, Trash2 } from "lucide-react";
import { useExpenses } from "../hooks/useExpenses";
import {
  expenseService,
  ExpenseStatus,
  ExpenseCategory,
  type Expense,
} from "@/services/expenseService";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useSuppliers } from "../hooks/useSuppliers";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import Button from "@/components/ui/Button";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { toast } from "sonner";

const STATUS_FILTER_OPTIONS: Array<{ value: ExpenseStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All Statuses" },
  { value: ExpenseStatus.DRAFT, label: "Draft" },
  { value: ExpenseStatus.PENDING, label: "Pending" },
  { value: ExpenseStatus.APPROVED, label: "Approved" },
  { value: ExpenseStatus.REJECTED, label: "Rejected" },
  { value: ExpenseStatus.PAID, label: "Paid" },
  { value: ExpenseStatus.CANCELLED, label: "Cancelled" },
];

const CATEGORY_FILTER_OPTIONS: Array<{ value: ExpenseCategory | "ALL"; label: string }> = [
  { value: "ALL", label: "All Categories" },
  { value: ExpenseCategory.OPERATING, label: "Operating" },
  { value: ExpenseCategory.MEDICAL_SUPPLIES, label: "Medical Supplies" },
  { value: ExpenseCategory.UTILITIES, label: "Utilities" },
  { value: ExpenseCategory.RENT, label: "Rent" },
  { value: ExpenseCategory.SALARIES, label: "Salaries" },
  { value: ExpenseCategory.MAINTENANCE, label: "Maintenance" },
  { value: ExpenseCategory.TRANSPORTATION, label: "Transportation" },
  { value: ExpenseCategory.MARKETING, label: "Marketing" },
  { value: ExpenseCategory.INSURANCE, label: "Insurance" },
  { value: ExpenseCategory.TAXES, label: "Taxes & Fees" },
  { value: ExpenseCategory.PROFESSIONAL_SERVICES, label: "Professional Services" },
  { value: ExpenseCategory.OTHER, label: "Other" },
];

export default function ExpensesList() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ExpenseStatus | "ALL">("ALL");
  const [category, setCategory] = useState<ExpenseCategory | "ALL">("ALL");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const { locations } = useLocations({ autoFetch: true, initialParams: { limit: 100 } });
  const {
    suppliers,
  } = useSuppliers({ autoFetch: true, initialParams: { limit: 100, status: "ACTIVE" } });

  const { expenses, isLoading, error } = useExpenses({
    params: {
      page,
      limit,
      search: search || undefined,
      status: status !== "ALL" ? status : undefined,
      category: category !== "ALL" ? category : undefined,
      sortBy: "expenseDate",
      sortOrder: "desc",
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => expenseService.deleteExpense(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["expenses"] });
      const previous = queryClient.getQueryData<any>(["expenses", {
        page,
        limit,
        search: search || undefined,
        status: status !== "ALL" ? status : undefined,
        category: category !== "ALL" ? category : undefined,
        sortBy: "expenseDate",
        sortOrder: "desc",
      }]);

      if (previous) {
        queryClient.setQueryData(["expenses", {
          page,
          limit,
          search: search || undefined,
          status: status !== "ALL" ? status : undefined,
          category: category !== "ALL" ? category : undefined,
          sortBy: "expenseDate",
          sortOrder: "desc",
        }], {
          ...previous,
          items: previous.items?.filter((e: Expense) => e.id !== id) || [],
          total: Math.max(0, (previous.total || 0) - 1),
        });
      }

      return { previous };
    },
    onError: (err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["expenses"], context.previous);
      }
      toast.error("Failed to delete expense", {
        description: (err as any)?.message || "An error occurred",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      toast.success("Expense deleted");
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("Delete this expense? This does not affect inventory or bills.")) {
      deleteMutation.mutate(id);
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Purchases", href: "/purchases" },
    { label: "Expenses" },
  ];

  const actions: ActionButton[] = useMemo(
    () => [
      {
        label: "New Expense",
        variant: "primary",
        icon: isClient ? Plus : undefined,
        onClick: () => router.push("/purchases/expenses/new"),
      },
    ],
    [router, isClient]
  );

  const statusFilter: FilterConfig<ExpenseStatus | "ALL"> = {
    key: "status",
    label: "Status",
    value: status,
    defaultValue: "ALL",
    options: STATUS_FILTER_OPTIONS,
    onChange: (value) => setStatus(value),
    onClear: () => setStatus("ALL"),
  };

  const categoryFilter: FilterConfig<ExpenseCategory | "ALL"> = {
    key: "category",
    label: "Category",
    value: category,
    defaultValue: "ALL",
    options: CATEGORY_FILTER_OPTIONS,
    onChange: (value) => setCategory(value),
    onClear: () => setCategory("ALL"),
  };

  const columns: ColumnDef<Expense>[] = useMemo(
    () => [
      {
        id: "expenseNumber",
        header: "Expense #",
        accessorKey: "expenseNumber",
        sortable: true,
        cell: (row) => (
          <span className="font-medium text-primary">{row.expenseNumber}</span>
        ),
      },
      {
        id: "date",
        header: "Date",
        accessorKey: "expenseDate",
        sortable: true,
        cell: (row) => {
          const d = new Date(row.expenseDate);
          return <span className="text-sm">{format(d, "MMM dd, yyyy")}</span>;
        },
      },
      {
        id: "account",
        header: "Account",
        accessorKey: "accountName",
        sortable: false,
        cell: (row) => (
          <div className="text-sm">
            <div className="font-medium">{row.accountName}</div>
            <div className="text-xs text-muted-foreground">{row.accountCode}</div>
          </div>
        ),
      },
      {
        id: "category",
        header: "Category",
        accessorKey: "category",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.category.replace(/_/g, " ")}
          </span>
        ),
      },
      {
        id: "location",
        header: "Location",
        accessorKey: "locationName",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.locationName || "N/A"}
          </span>
        ),
      },
      {
        id: "vendor",
        header: "Vendor",
        accessorKey: "vendorName",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.vendorName || "N/A"}
          </span>
        ),
      },
      {
        id: "amount",
        header: "Amount",
        accessorKey: "amount",
        sortable: true,
        cell: (row) => (
          <span className="font-semibold">${row.amount.toFixed(2)}</span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        sortable: true,
        cell: (row) => {
          const colorMap: Record<ExpenseStatus, string> = {
            DRAFT: "bg-gray-100 text-gray-800",
            PENDING: "bg-yellow-100 text-yellow-800",
            APPROVED: "bg-blue-100 text-blue-800",
            REJECTED: "bg-red-100 text-red-800",
            PAID: "bg-green-100 text-green-800",
            CANCELLED: "bg-gray-100 text-gray-500",
          };

          return (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                colorMap[row.status] || "bg-gray-100 text-gray-800"
              )}
            >
              {row.status}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "",
        sortable: false,
        cell: (row) =>
          isClient ? (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/purchases/expenses/${row.id}`)}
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
          ) : null,
      },
    ],
    [router, isClient, deleteMutation.isPending]
  );

  if (error) {
    return (
      <div className="p-6">
        <p className="text-sm text-destructive">Error loading expenses: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Expenses"
        subtitle="Track operating and purchasing-related expenses"
        breadcrumbs={breadcrumbs}
        actions={actions}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search by expense number or description...",
        }}
        filters={[statusFilter, categoryFilter]}
      />

      {isLoading && !expenses ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading expenses...</div>
        </div>
      ) : expenses && expenses.items.length > 0 ? (
        <DataTable
          data={expenses.items}
          columns={columns}
          pagination={{
            page,
            pageSize: limit,
            total: expenses.total,
            totalPages: expenses.totalPages,
            onPageChange: setPage,
            onPageSizeChange: setLimit,
          }}
        />
      ) : (
        <EmptyState
          title="No expenses recorded"
          description="Start by recording your first operating or purchasing expense."
          primaryAction={{
            label: "Record Expense",
            onClick: () => router.push("/purchases/expenses/new"),
          }}
        />
      )}
    </div>
  );
}



