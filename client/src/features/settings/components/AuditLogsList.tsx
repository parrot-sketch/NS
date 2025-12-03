"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ShieldCheck, Search, Filter } from "lucide-react";
import { useAuditLogs } from "../hooks/useAuditLogs";
import ModuleHeader from "@/components/layout/ModuleHeader";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig } from "@/components/layout/types";
import type { AuditLog } from "@/services/auditService";
import { cn } from "@/lib/utils";

const ACTION_OPTIONS = [
  { value: "ALL", label: "All actions" },
  { value: "CREATE", label: "Create" },
  { value: "READ", label: "Read" },
  { value: "UPDATE", label: "Update" },
  { value: "DELETE", label: "Delete" },
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All statuses" },
  { value: "SUCCESS", label: "Success" },
  { value: "FAILURE", label: "Failure" },
];

export default function AuditLogsList() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<string | "ALL">("ALL");
  const [status, setStatus] = useState<string | "ALL">("ALL");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const { logs, isLoading, error } = useAuditLogs({
    params: {
      page,
      limit,
      search: search || undefined,
      action: action !== "ALL" ? action : undefined,
      status: status !== "ALL" ? status : undefined,
      sortBy: "timestamp",
      sortOrder: "desc",
    },
  });

  const actionFilter: FilterConfig<string | "ALL"> = {
    key: "action",
    label: "Action",
    value: action,
    defaultValue: "ALL",
    options: ACTION_OPTIONS,
    onChange: (value) => setAction(value),
    onClear: () => setAction("ALL"),
  };

  const statusFilter: FilterConfig<string | "ALL"> = {
    key: "status",
    label: "Status",
    value: status,
    defaultValue: "ALL",
    options: STATUS_OPTIONS,
    onChange: (value) => setStatus(value),
    onClear: () => setStatus("ALL"),
  };

  const columns: ColumnDef<AuditLog>[] = useMemo(
    () => [
      {
        id: "timestamp",
        header: "Time",
        accessorKey: "timestamp",
        sortable: true,
        cell: (row) => {
          const d = new Date(row.timestamp);
          return (
            <div className="text-sm">
              <div>{format(d, "MMM dd, yyyy")}</div>
              <div className="text-xs text-muted-foreground">
                {format(d, "HH:mm:ss")}
              </div>
            </div>
          );
        },
      },
      {
        id: "user",
        header: "User",
        accessorKey: "userName",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.userName || row.userId || "System"}
          </span>
        ),
      },
      {
        id: "action",
        header: "Action",
        accessorKey: "action",
        sortable: true,
        cell: (row) => (
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {row.action}
          </span>
        ),
      },
      {
        id: "resource",
        header: "Resource",
        accessorKey: "resource",
        sortable: true,
        cell: (row) => {
          const label = row.resourceLabel || row.resource;

          // Map known resources to deep links
          let href: string | null = null;
          if (row.resource === "InventoryAdjustment" && row.resourceId) {
            href = `/inventory/adjustments/${row.resourceId}`;
          } else if (row.resource === "Expense" && row.resourceId) {
            href = `/purchases/expenses/${row.resourceId}`;
          }

          return (
            <div className="text-sm">
              {href ? (
                <button
                  type="button"
                  onClick={() => router.push(href!)}
                  className="font-medium text-primary hover:underline"
                >
                  {label}
                </button>
              ) : (
                <div className="font-medium">{label}</div>
              )}
              {row.resourceId && (
                <div className="text-xs text-muted-foreground">
                  {row.resource} · ID: {row.resourceId}
                </div>
              )}
              {row.locationName && (
                <div className="text-xs text-muted-foreground">
                  Location: {row.locationName}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        sortable: true,
        cell: (row) => {
          const success = row.status === "SUCCESS";
          return (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                success
                  ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                  : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
              )}
            >
              {row.status}
            </span>
          );
        },
      },
      {
        id: "ip",
        header: "IP",
        accessorKey: "ipAddress",
        sortable: false,
        cell: (row) => (
          <span className="text-xs text-muted-foreground">
            {row.ipAddress || "-"}
          </span>
        ),
      },
    ],
    []
  );

  if (error) {
    return (
      <div className="p-6">
        <p className="text-sm text-destructive">
          Error loading audit logs: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Audit Logs"
        subtitle="Review a unified trail of critical actions across inventory, purchases, and configuration."
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search by action, resource, or status...",
        }}
        filters={[actionFilter, statusFilter]}
      />

      {isLoading && !logs ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Filter className="h-4 w-4" />
            <span>Loading audit trail…</span>
          </div>
        </div>
      ) : logs && logs.items.length > 0 ? (
        <DataTable
          data={logs.items}
          columns={columns}
          pagination={{
            page,
            pageSize: limit,
            total: logs.total,
            totalPages: logs.totalPages,
            onPageChange: setPage,
            onPageSizeChange: setLimit,
          }}
        />
      ) : (
        <EmptyState
          title="No audit activity yet"
          description="As you perform actions like inventory adjustments, receives, and expense changes, they will appear here."
        />
      )}
    </div>
  );
}


