/**
 * Location Transfers List Component
 * Clean, minimal list view for location transfers
 */

"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Eye, ArrowRightLeft, Package, MapPin, CheckCircle, XCircle, Truck, Download, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTransfers, useCancelTransfer, useApproveTransfer, useRejectTransfer, useShipTransfer, useReceiveTransfer } from "../hooks/useTransfers";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";
import type { LocationTransfer, TransferStatus } from "@/services/locationTransferService";

const statusConfig: Record<TransferStatus, { label: string; className: string }> = {
  PENDING: {
    label: "Pending",
    className: "bg-warning/10 text-warning border-warning/20",
  },
  APPROVED: {
    label: "Approved",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  SHIPPED: {
    label: "Shipped",
    className: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  },
  IN_TRANSIT: {
    label: "In Transit",
    className: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  },
  RECEIVED: {
    label: "Received",
    className: "bg-success/10 text-success border-success/20",
  },
  PARTIAL: {
    label: "Partial",
    className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground border-border",
  },
};

export default function TransfersList() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TransferStatus | "ALL">("ALL");
  const [isClient, setIsClient] = useState(false);
  
  // Dialog states
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    type: "approve" | "reject" | "ship" | "receive" | "cancel" | null;
    transferId: string | null;
    transferNumber?: string;
  }>({
    open: false,
    type: null,
    transferId: null,
  });
  
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    setIsClient(true);
  }, []);

  const params = useMemo(
    () => ({
      page,
      limit,
      search: search || undefined,
      status: statusFilter !== "ALL" ? statusFilter : undefined,
      sortBy: "requestedDate",
      sortOrder: "desc" as const,
    }),
    [page, limit, search, statusFilter]
  );

  const { data, isLoading, error } = useTransfers(params);
  const cancelTransfer = useCancelTransfer();
  const approveTransfer = useApproveTransfer();
  const rejectTransfer = useRejectTransfer();
  const shipTransfer = useShipTransfer();
  const receiveTransfer = useReceiveTransfer();

  const transfers = useMemo(() => {
    if (!data) return [];
    // Backend returns { data: [], total, page, limit, totalPages }
    return data.data || [];
  }, [data]);

  const openConfirmDialog = (type: "approve" | "reject" | "ship" | "receive" | "cancel", transferId: string, transferNumber?: string) => {
    setConfirmDialog({
      open: true,
      type,
      transferId,
      transferNumber,
    });
    if (type === "reject") {
      setRejectReason("");
    }
  };

  const closeConfirmDialog = () => {
    setConfirmDialog({
      open: false,
      type: null,
      transferId: null,
    });
    setRejectReason("");
  };

  const handleConfirm = async () => {
    if (!confirmDialog.transferId || !confirmDialog.type) return;

    // Validate reject reason
    if (confirmDialog.type === "reject" && !rejectReason.trim()) {
      return; // Don't close dialog, let user provide reason
    }

    try {
      switch (confirmDialog.type) {
        case "approve":
          await approveTransfer.mutateAsync({ id: confirmDialog.transferId, data: {} });
          break;
        case "reject":
          await rejectTransfer.mutateAsync({ id: confirmDialog.transferId, data: { rejectedReason: rejectReason } });
          break;
        case "ship":
          await shipTransfer.mutateAsync({ id: confirmDialog.transferId, data: {} });
          break;
        case "receive":
          const transfer = transfers.find(t => t.id === confirmDialog.transferId);
          if (transfer) {
            await receiveTransfer.mutateAsync({
              id: confirmDialog.transferId,
              data: {
                receivedDate: new Date().toISOString(),
                items: transfer.items.map(item => ({
                  transferItemId: item.id,
                  receivedQuantity: item.quantity,
                })),
              },
            });
          }
          break;
        case "cancel":
          await cancelTransfer.mutateAsync(confirmDialog.transferId);
          break;
      }
      closeConfirmDialog();
    } catch (error: any) {
      console.error(`Failed to ${confirmDialog.type} transfer:`, error);
      const errorMessage = error?.response?.data?.message || error?.message || `Failed to ${confirmDialog.type} transfer. Please try again.`;
      alert(errorMessage);
    }
  };

  const getDialogConfig = () => {
    const transferNum = confirmDialog.transferNumber ? ` #${confirmDialog.transferNumber}` : "";
    
    switch (confirmDialog.type) {
      case "approve":
        return {
          title: `Approve Transfer${transferNum}`,
          description: "This transfer will be approved and ready to ship. Stock will be reserved at the source location.",
          confirmLabel: "Approve",
          variant: "info" as const,
          isLoading: approveTransfer.isPending,
        };
      case "reject":
        return {
          title: `Reject Transfer${transferNum}`,
          description: "This transfer will be rejected. Please provide a reason below.",
          confirmLabel: "Reject",
          variant: "destructive" as const,
          isLoading: rejectTransfer.isPending,
        };
      case "ship":
        return {
          title: `Ship Transfer${transferNum}`,
          description: "Stock will be deducted from the source location. Make sure all items are ready for shipment.",
          confirmLabel: "Ship Transfer",
          variant: "warning" as const,
          isLoading: shipTransfer.isPending,
        };
      case "receive":
        return {
          title: `Receive Transfer${transferNum}`,
          description: "Stock will be added to the destination location. All items will be received at full quantity.",
          confirmLabel: "Receive Transfer",
          variant: "info" as const,
          isLoading: receiveTransfer.isPending,
        };
      case "cancel":
        return {
          title: `Cancel Transfer${transferNum}`,
          description: "This transfer will be cancelled. This action can only be done for pending or approved transfers.",
          confirmLabel: "Cancel Transfer",
          variant: "destructive" as const,
          isLoading: cancelTransfer.isPending,
        };
      default:
        return {
          title: "Confirm Action",
          description: "Are you sure you want to proceed?",
          confirmLabel: "Confirm",
          variant: "default" as const,
          isLoading: false,
        };
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Inventory", href: "/inventory" },
    { label: "Transfers", href: "/inventory/transfers" },
  ];

  const actionButtons: ActionButton[] = useMemo(() => [
    {
      label: "New Transfer",
      icon: isClient ? Plus : undefined,
      onClick: () => router.push("/inventory/transfers/new"),
      variant: "default",
    },
  ], [router, isClient]);

  const statusFilterOptions: FilterConfig<TransferStatus | "ALL"> = {
    label: "Status",
    key: "status",
    options: [
      { label: "All Statuses", value: "ALL" },
      ...Object.entries(statusConfig).map(([value, config]) => ({
        label: config.label,
        value: value as TransferStatus,
      })),
    ],
    value: statusFilter,
    defaultValue: "ALL",
    onChange: (value) => setStatusFilter(value as TransferStatus | "ALL"),
    onClear: () => setStatusFilter("ALL"),
  };

  const columns: ColumnDef<LocationTransfer>[] = [
    {
      accessorKey: "transferNumber",
      header: "Transfer #",
      cell: (row) => (
        <span className="font-medium">{row.transferNumber}</span>
      ),
    },
    {
      accessorKey: "requestedDate",
      header: "Requested",
      cell: (row) => {
        const date = row.requestedDate ? new Date(row.requestedDate) : null;
        return (
          <span className="text-muted-foreground">
            {date ? date.toLocaleDateString() : "-"}
          </span>
        );
      },
    },
    {
      id: "source",
      header: "From",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm">{row.sourceLocationName}</span>
        </div>
      ),
    },
    {
      id: "destination",
      header: "To",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm">{row.destinationLocationName}</span>
        </div>
      ),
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
      id: "totalQuantity",
      header: "Total Qty",
      cell: (row) => {
        const totalQty = row.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
        return (
          <span className="font-medium">{totalQty}</span>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (row) => {
        const config = statusConfig[row.status] || statusConfig.PENDING;
        return (
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
              config.className
            )}
          >
            {config.label}
          </span>
        );
      },
    },
    {
      accessorKey: "requestedByName",
      header: "Requested By",
      cell: (row) => (
        <span className="text-muted-foreground text-sm">
          {row.requestedByName || "-"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (row) => (
        isClient ? (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => router.push(`/inventory/transfers/${row.id}`)}
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors"
              title="View Details"
            >
              <Eye className="h-4 w-4" />
            </button>
            
            {/* Approve - Only for PENDING transfers that require approval */}
            {row.status === "PENDING" && row.requiresApproval && (
              <button
                onClick={() => openConfirmDialog("approve", row.id, row.transferNumber)}
                className="p-1.5 text-success hover:text-success/80 hover:bg-success/10 rounded transition-colors"
                title="Approve"
                disabled={approveTransfer.isPending}
              >
                <CheckCircle className="h-4 w-4" />
              </button>
            )}
            
            {/* Reject - Only for PENDING transfers that require approval */}
            {row.status === "PENDING" && row.requiresApproval && (
              <button
                onClick={() => openConfirmDialog("reject", row.id, row.transferNumber)}
                className="p-1.5 text-destructive hover:text-destructive/80 hover:bg-destructive/10 rounded transition-colors"
                title="Reject"
                disabled={rejectTransfer.isPending}
              >
                <XCircle className="h-4 w-4" />
              </button>
            )}
            
            {/* Ship - For APPROVED or PENDING (if no approval required) */}
            {(row.status === "APPROVED" || (row.status === "PENDING" && !row.requiresApproval)) && (
              <button
                onClick={() => openConfirmDialog("ship", row.id, row.transferNumber)}
                className="p-1.5 text-primary hover:text-primary/80 hover:bg-primary/10 rounded transition-colors"
                title="Ship Transfer"
                disabled={shipTransfer.isPending}
              >
                <Truck className="h-4 w-4" />
              </button>
            )}
            
            {/* Receive - For SHIPPED or IN_TRANSIT */}
            {(row.status === "SHIPPED" || row.status === "IN_TRANSIT") && (
              <button
                onClick={() => openConfirmDialog("receive", row.id, row.transferNumber)}
                className="p-1.5 text-success hover:text-success/80 hover:bg-success/10 rounded transition-colors"
                title="Receive Transfer"
                disabled={receiveTransfer.isPending}
              >
                <Download className="h-4 w-4" />
              </button>
            )}
            
            {/* Cancel - For PENDING or APPROVED */}
            {(row.status === "PENDING" || row.status === "APPROVED") && (
              <button
                onClick={() => openConfirmDialog("cancel", row.id, row.transferNumber)}
                className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors"
                title="Cancel"
                disabled={cancelTransfer.isPending}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : null
      ),
    },
  ];

  if (error) {
    return (
      <div className="p-6">
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          Error loading transfers: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Location Transfers"
        description="Transfer stock between locations with full tracking and approval workflows"
        breadcrumbs={breadcrumbs}
        actionButtons={actionButtons}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search by transfer number...",
        }}
        filters={[statusFilterOptions]}
      />

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : transfers.length === 0 ? (
        <EmptyState
          icon={isClient ? <ArrowRightLeft className="h-12 w-12 text-muted-foreground" /> : undefined}
          title="No transfers found"
          description="Get started by creating your first location transfer"
          primaryAction={{
            label: "Create Transfer",
            onClick: () => router.push("/inventory/transfers/new"),
            icon: isClient ? <Plus className="h-4 w-4" /> : undefined,
          }}
        />
      ) : (
        <DataTable
          data={transfers}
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

      {/* Confirmation Dialog */}
      {confirmDialog.type && (
        <ConfirmDialog
          open={confirmDialog.open}
          onClose={closeConfirmDialog}
          onConfirm={handleConfirm}
          disabled={confirmDialog.type === "reject" && !rejectReason.trim()}
          {...getDialogConfig()}
        >
          {confirmDialog.type === "reject" && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-foreground mb-2">
                Rejection Reason <span className="text-destructive">*</span>
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Please provide a reason for rejecting this transfer..."
                rows={3}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                autoFocus
              />
              {!rejectReason.trim() && (
                <p className="mt-1.5 text-xs text-destructive">Rejection reason is required</p>
              )}
            </div>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}

