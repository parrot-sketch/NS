/**
 * VendorCreditsList Component
 * Branded list view for vendor credits
 */

"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { FileX, RefreshCcw } from "lucide-react";
import ModuleHeader from "@/components/layout/ModuleHeader";
import DataTable from "@/components/data-display/DataTable";
import type { ColumnDef } from "@/components/data-display/DataTable";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
  useVendorCredits,
  type VendorCredit,
  type VendorCreditStatus,
  type VendorCreditType,
} from "../hooks/useVendorCredits";

const STATUS_COLORS: Record<VendorCreditStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-900/40 dark:text-gray-300",
  APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  PARTIALLY_APPLIED:
    "bg-[#fb8b24]/10 text-[#fb8b24] border border-[#fb8b24]/50 dark:bg-[#fb8b24]/20",
  FULLY_APPLIED: "bg-[#0f4c5c]/10 text-[#0f4c5c] border border-[#0f4c5c]/60 dark:bg-[#0f4c5c]/30",
  VOID: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

const TYPE_LABELS: Record<VendorCreditType, string> = {
  INVENTORY_RETURN: "Inventory Return",
  PRICE_ADJUSTMENT: "Price Adjustment",
};

export default function VendorCreditsList() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<VendorCreditStatus | "ALL">("ALL");
  const [type, setType] = useState<VendorCreditType | "ALL">("ALL");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const { credits, total, totalPages, isLoading, error, refetch } = useVendorCredits({
    params: {
      page,
      limit,
      search: search || undefined,
      status: status !== "ALL" ? (status as VendorCreditStatus) : undefined,
      type: type !== "ALL" ? (type as VendorCreditType) : undefined,
      sortBy: "creditDate",
      sortOrder: "desc",
    },
  });

  const columns: ColumnDef<VendorCredit>[] = useMemo(
    () => [
      {
        id: "creditNumber",
        header: "Credit #",
        accessorKey: "creditNumber",
        sortable: true,
        cell: (row) => (
          <span className="font-medium text-foreground">{row.creditNumber}</span>
        ),
      },
      {
        id: "supplierName",
        header: "Vendor",
        accessorKey: "supplierName",
        sortable: true,
        cell: (row) => (
          <span className="text-sm text-foreground">{row.supplierName}</span>
        ),
      },
      {
        id: "related",
        header: "Related To",
        sortable: false,
        cell: (row) => (
          <div className="text-xs space-y-0.5">
            {row.billNumber && (
              <div className="text-muted-foreground">Bill: {row.billNumber}</div>
            )}
            {row.orderNumber && (
              <div className="text-muted-foreground">PO: {row.orderNumber}</div>
            )}
            {!row.billNumber && !row.orderNumber && (
              <span className="text-muted-foreground">Standalone</span>
            )}
          </div>
        ),
      },
      {
        id: "type",
        header: "Type",
        accessorKey: "type",
        sortable: true,
        cell: (row) => (
          <span className="text-xs font-medium text-muted-foreground">
            {TYPE_LABELS[row.type]}
          </span>
        ),
      },
      {
        id: "creditDate",
        header: "Credit Date",
        accessorKey: "creditDate",
        sortable: true,
        cell: (row) => (
          <span className="text-sm">
            {format(new Date(row.creditDate), "MMM dd, yyyy")}
          </span>
        ),
      },
      {
        id: "totalAmount",
        header: "Total",
        accessorKey: "totalAmount",
        sortable: true,
        cell: (row) => (
          <span className="font-medium">
            ${row.totalAmount.toFixed(2)}
          </span>
        ),
      },
      {
        id: "appliedAmount",
        header: "Applied",
        accessorKey: "appliedAmount",
        sortable: true,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            ${row.appliedAmount.toFixed(2)}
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
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border",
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

  const actions = useMemo(
    () => [
      {
        label: "New Vendor Credit",
        onClick: () => router.push("/purchases/credits/new"),
        variant: "primary" as const,
        icon: isClient ? FileX : undefined,
      },
      {
        label: "Refresh",
        onClick: () => refetch(),
        variant: "outline" as const,
        icon: isClient ? RefreshCcw : undefined,
      },
    ],
    [router, refetch, isClient]
  );

  const filters = [
    {
      key: "status",
      label: "Status",
      type: "select" as const,
      options: [
        { value: "ALL", label: "All Statuses" },
        { value: "DRAFT", label: "Draft" },
        { value: "APPROVED", label: "Approved" },
        { value: "PARTIALLY_APPLIED", label: "Partially Applied" },
        { value: "FULLY_APPLIED", label: "Fully Applied" },
        { value: "VOID", label: "Void" },
      ],
      value: status,
      onChange: (value: string) => setStatus(value as VendorCreditStatus | "ALL"),
      defaultValue: "ALL",
    },
    {
      key: "type",
      label: "Type",
      type: "select" as const,
      options: [
        { value: "ALL", label: "All Types" },
        { value: "INVENTORY_RETURN", label: "Inventory Return" },
        { value: "PRICE_ADJUSTMENT", label: "Price Adjustment" },
      ],
      value: type,
      onChange: (value: string) => setType(value as VendorCreditType | "ALL"),
      defaultValue: "ALL",
    },
  ];

  const stats = credits.length
    ? [
        {
          label: "Total Credits",
          value: total.toString(),
        },
        {
          label: "Credit Value",
          value: `$${credits
            .reduce((sum, c) => sum + c.totalAmount, 0)
            .toFixed(2)}`,
        },
        {
          label: "Unapplied",
          value: `$${credits
            .reduce((sum, c) => sum + (c.totalAmount - c.appliedAmount), 0)
            .toFixed(2)}`,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Vendor Credits"
        description="Track supplier credits and returns applied against your bills."
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search by credit #, vendor, or bill...",
        }}
        filters={filters}
        actions={actions}
        stats={stats}
      />

      {!isLoading && credits.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/40 px-6 py-12 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#5f0f40]/10 text-[#5f0f40]">
            <FileX className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            No vendor credits yet
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Record returns or credits from suppliers and apply them to outstanding
            bills to keep your payables accurate.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              onClick={() => router.push("/purchases/credits/new")}
            >
              New Vendor Credit
            </Button>
          </div>
        </div>
      ) : (
        <DataTable<VendorCredit>
          columns={columns}
          data={credits}
          isLoading={isLoading}
          error={error}
          pagination={{
            page,
            pageSize: limit,
            total,
            totalPages,
            onPageChange: setPage,
            onPageSizeChange: setLimit,
          }}
          emptyMessage="No vendor credits found."
        />
      )}
    </div>
  );
}


