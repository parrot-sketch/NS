/**
 * AccountsList Component
 * Main component for displaying accounts list
 */

"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Eye, Edit, Trash2, DollarSign, Building2, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { useAccounts } from "../hooks/useAccounts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { accountService, AccountType, type Account } from "@/services/accountService";
import ModuleHeader from "@/components/layout/ModuleHeader";
import DataTable from "@/components/data-display/DataTable";
import Button from "@/components/ui/Button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton } from "@/components/layout/types";

const ACCOUNT_TYPE_OPTIONS = [
  { value: "ALL", label: "All Types" },
  { value: AccountType.ASSET, label: "Asset" },
  { value: AccountType.LIABILITY, label: "Liability" },
  { value: AccountType.REVENUE, label: "Revenue" },
  { value: AccountType.EXPENSE, label: "Expense" },
  { value: AccountType.EQUITY, label: "Equity" },
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Status" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  [AccountType.ASSET]: "Asset",
  [AccountType.LIABILITY]: "Liability",
  [AccountType.REVENUE]: "Revenue",
  [AccountType.EXPENSE]: "Expense",
  [AccountType.EQUITY]: "Equity",
};

const ACCOUNT_TYPE_COLORS: Record<AccountType, string> = {
  [AccountType.ASSET]: "text-primary",
  [AccountType.LIABILITY]: "text-warning",
  [AccountType.REVENUE]: "text-success",
  [AccountType.EXPENSE]: "text-error",
  [AccountType.EQUITY]: "text-info",
};

export default function AccountsList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);
  const {
    accounts,
    total,
    page,
    limit,
    totalPages,
    isLoading,
    error,
    search,
    setSearch,
    type,
    setType,
    isActive,
    setIsActive,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    goToPage,
    setLimit,
    refetch,
  } = useAccounts({ autoFetch: true });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await accountService.deleteAccount(id);
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["accounts"] });
      const previousAccounts = queryClient.getQueryData(["accounts"]);

      queryClient.setQueryData(["accounts"], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          items: old.items?.filter((account: Account) => account.id !== id) || [],
          total: old.total - 1,
        };
      });

      return { previousAccounts };
    },
    onError: (err, id, context) => {
      if (context?.previousAccounts) {
        queryClient.setQueryData(["accounts"], context.previousAccounts);
      }
      toast.error("Failed to delete account", {
        description: err.message || "An error occurred",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["accounts", "by-type"] });
      toast.success("Account deleted successfully");
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this account? This action cannot be undone.")) {
      deleteMutation.mutate(id);
    }
  };

  // Essential account codes (auto-configured by system)
  const ESSENTIAL_ACCOUNT_CODES = [
    "1200", "1210", "1220", "1300", "1400", // Assets
    "2000", // Liabilities
    "4000", "4100", "4300", // Revenue
    "5000", "5100", "5200", "5300", // Expenses
  ];

  const columns: ColumnDef<Account>[] = [
    {
      accessorKey: "code",
      header: "Code",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-mono font-medium text-primary">{row.code}</span>
          {ESSENTIAL_ACCOUNT_CODES.includes(row.code) && (
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary"
              title="Essential account - automatically configured by the system"
            >
              System
            </span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: (row) => (
        <span className="font-medium">{row.name}</span>
      ),
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: (row) => (
        <span className={cn("text-sm font-medium", ACCOUNT_TYPE_COLORS[row.type])}>
          {ACCOUNT_TYPE_LABELS[row.type]}
        </span>
      ),
    },
    {
      accessorKey: "parent",
      header: "Parent",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {row.parent?.name || "-"}
        </span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {row.description || "-"}
        </span>
      ),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: (row) => (
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
            row.isActive
              ? "bg-success/10 text-success"
              : "bg-muted text-muted-foreground"
          )}
        >
          {row.isActive ? "Active" : "Inactive"}
        </span>
      ),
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
              onClick={() => router.push(`/accounts/${row.id}`)}
              className="h-8 w-8 p-0"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/accounts/${row.id}/edit`)}
              className="h-8 w-8 p-0"
            >
              <Edit className="h-4 w-4" />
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

  const actions: ActionButton[] = useMemo(() => [
    {
      label: "New Account",
      onClick: () => router.push("/accounts/new"),
      variant: "primary",
      icon: isClient ? Plus : undefined,
    },
  ], [router, isClient]);

  const filters: FilterConfig[] = [
    {
      key: "type",
      label: "Account Type",
      type: "select",
      options: ACCOUNT_TYPE_OPTIONS,
      value: type,
      onChange: (value: string) => setType(value as AccountType | "ALL"),
      defaultValue: "ALL",
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      options: STATUS_OPTIONS,
      value: isActive === "ALL" ? "ALL" : isActive ? "true" : "false",
      onChange: (value: string) => {
        if (value === "ALL") {
          setIsActive("ALL");
        } else {
          setIsActive(value === "true");
        }
      },
      defaultValue: "ALL",
    },
  ];

  const stats = [
    {
      label: "Total Accounts",
      value: total.toString(),
    },
    {
      label: "Active",
      value: accounts.filter((a) => a.isActive).length.toString(),
    },
    {
      label: "By Type",
      value: `${new Set(accounts.map((a) => a.type)).size} types`,
    },
  ];

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Chart of Accounts"
        description="Manage your financial accounts for tracking revenue, expenses, assets, and liabilities"
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search accounts...",
        }}
        filters={filters}
        actions={actions}
        stats={stats}
      />

      <DataTable
        data={accounts}
        columns={columns}
        isLoading={isLoading}
        error={error}
        pagination={{
          page,
          pageSize: limit,
          total,
          totalPages,
          onPageChange: goToPage,
          onPageSizeChange: setLimit,
        }}
        emptyMessage="No accounts found. Create your first account to get started."
      />
    </div>
  );
}

