/**
 * Invoices List Component
 * Clean, minimal list view for invoices
 */

"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Eye, Edit, Trash2, FileText, Send, Printer, Copy, CheckCircle, DollarSign, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useInvoices } from "../hooks/useInvoices";
import { invoiceService, type InvoiceStatus } from "@/services/invoiceService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";
import type { Invoice } from "@/services/invoiceService";
import { toast } from "sonner";

const INVOICE_STATUSES: Array<{ value: InvoiceStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "SENT", label: "Sent" },
  { value: "PARTIALLY_PAID", label: "Partially Paid" },
  { value: "PAID", label: "Paid" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_COLORS: Record<InvoiceStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  SENT: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  PARTIALLY_PAID: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  PAID: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  OVERDUE: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  CANCELLED: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function InvoicesList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<InvoiceStatus | undefined>(undefined);
  const [isClient, setIsClient] = useState(false);
  
  // Dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    type: "send" | "retry" | "delete" | null;
    invoiceId: string | null;
    invoiceNumber?: string;
  }>({
    open: false,
    type: null,
    invoiceId: null,
  });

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

  const { invoices, isLoading, error } = useInvoices({
    params,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => invoiceService.deleteInvoice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["invoices"],
        refetchType: "active",
      });
    },
  });

  const sendInvoiceMutation = useMutation({
    mutationFn: (id: string) => invoiceService.updateInvoiceStatus(id, "SENT"),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["invoices"],
        refetchType: "active",
      });
      toast.success("Invoice sent successfully. ETIMS submission in progress...");
    },
    onError: (error: Error) => {
      toast.error(`Failed to send invoice: ${error.message}`);
    },
  });

  const retryEtimsMutation = useMutation({
    mutationFn: (id: string) => invoiceService.submitToEtims(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["invoices"],
        refetchType: "active",
      });
      toast.success("ETIMS submission retried. Please check status shortly.");
    },
    onError: (error: Error) => {
      toast.error(`Failed to retry ETIMS submission: ${error.message}`);
    },
  });

  const handleDelete = (id: string, invoiceNumber: string) => {
    setConfirmDialog({
      open: true,
      type: "delete",
      invoiceId: id,
      invoiceNumber,
    });
  };

  const handleSendInvoice = (id: string) => {
    setConfirmDialog({
      open: true,
      type: "send",
      invoiceId: id,
    });
  };

  const handleRetryEtims = (id: string) => {
    setConfirmDialog({
      open: true,
      type: "retry",
      invoiceId: id,
    });
  };

  const closeConfirmDialog = () => {
    setConfirmDialog({
      open: false,
      type: null,
      invoiceId: null,
    });
  };

  const handleConfirm = async () => {
    if (!confirmDialog.invoiceId) return;

    try {
      switch (confirmDialog.type) {
        case "delete":
          await deleteMutation.mutateAsync(confirmDialog.invoiceId);
          break;
        case "send":
          await sendInvoiceMutation.mutateAsync(confirmDialog.invoiceId);
          break;
        case "retry":
          await retryEtimsMutation.mutateAsync(confirmDialog.invoiceId);
          break;
      }
      closeConfirmDialog();
    } catch (error) {
      console.error("Action failed:", error);
      // Error toast is handled by mutation
    }
  };

  const getDialogConfig = () => {
    switch (confirmDialog.type) {
      case "send":
        return {
          title: "Send Invoice",
          description: "Are you sure you want to send this invoice? This will finalize it and automatically submit it to ETIMS for tax compliance.",
          confirmLabel: "Send Invoice",
          variant: "info" as const,
          isLoading: sendInvoiceMutation.isPending,
        };
      case "retry":
        return {
          title: "Retry ETIMS Submission",
          description: "This will retry submitting the invoice to ETIMS. Do you want to continue?",
          confirmLabel: "Retry Submission",
          variant: "warning" as const,
          isLoading: retryEtimsMutation.isPending,
        };
      case "delete":
        return {
          title: "Delete Invoice",
          description: `Are you sure you want to delete invoice ${confirmDialog.invoiceNumber}? This action cannot be undone.`,
          confirmLabel: "Delete",
          variant: "destructive" as const,
          isLoading: deleteMutation.isPending,
        };
      default:
        return {
          title: "Confirm Action",
          description: "Are you sure?",
          confirmLabel: "Confirm",
          variant: "default" as const,
          isLoading: false,
        };
    }
  };

  const statusOptions: FilterConfig<InvoiceStatus | "ALL"> = {
    key: "status",
    label: "Status",
    value: status || "ALL",
    options: INVOICE_STATUSES,
    onChange: (value) => {
      if (value === "ALL") {
        setStatus(undefined);
      } else {
        setStatus(value as InvoiceStatus);
      }
    },
    onClear: () => setStatus(undefined),
  };

  const actions: ActionButton[] = useMemo(
    () => [
      {
        label: "New Invoice",
        onClick: () => router.push("/sales/invoices/new"),
        variant: "primary",
        icon: isClient ? Plus : undefined,
      },
    ],
    [router, isClient]
  );

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Invoices" },
  ];

  const columns: ColumnDef<Invoice>[] = useMemo(
    () => [
      {
        id: "invoiceNumber",
        header: "Invoice #",
        accessorKey: "invoiceNumber",
        sortable: true,
        cell: (row) => (
          <span className="font-medium text-foreground">{row.invoiceNumber}</span>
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
        id: "invoiceDate",
        header: "Invoice Date",
        accessorKey: "invoiceDate",
        sortable: true,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {new Date(row.invoiceDate).toLocaleDateString()}
          </span>
        ),
      },
      {
        id: "dueDate",
        header: "Due Date",
        accessorKey: "dueDate",
        sortable: false,
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.dueDate
              ? new Date(row.dueDate).toLocaleDateString()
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
    ],
    []
  );

  const getRowActions = useMemo(() => (invoice: Invoice): Array<{
    label: string;
    onClick: () => void;
    icon: React.ReactNode;
    variant?: "default" | "destructive" | "ghost" | "outline";
  }> => {
    if (!isClient) return [];
    
    const actions: Array<{
      label: string;
      onClick: () => void;
      icon: React.ReactNode;
      variant?: "default" | "destructive" | "ghost" | "outline";
    }> = [
      {
        label: "View Details",
        onClick: () => router.push(`/sales/invoices/${invoice.id}`),
        icon: <Eye className="h-4 w-4" />,
      },
    ];

    // Add edit action only for DRAFT status
    if (invoice.status === "DRAFT") {
      actions.push({
        label: "Edit",
        onClick: () => router.push(`/sales/invoices/${invoice.id}/edit`),
        icon: <Edit className="h-4 w-4" />,
      });
      // Add Send Invoice action for DRAFT invoices
      actions.push({
        label: "Send Invoice",
        onClick: () => handleSendInvoice(invoice.id),
        icon: <Send className="h-4 w-4" />,
      });
    }

    // Add payment actions for unpaid invoices
    if (invoice.status !== "PAID" && invoice.status !== "CANCELLED") {
      actions.push({
        label: "Record Payment",
        onClick: () => router.push(`/sales/invoices/${invoice.id}?tab=payments`),
        icon: <DollarSign className="h-4 w-4" />,
      });
    }

    // Add Retry ETIMS action if submission failed
    if (invoice.etimsStatus === "FAILED") {
      actions.push({
        label: "Retry ETIMS Submission",
        onClick: () => handleRetryEtims(invoice.id),
        icon: <RefreshCw className="h-4 w-4" />,
      });
    }

    // Add workflow actions
    if (invoice.status === "DRAFT" || invoice.status === "SENT") {
      actions.push(
        {
          label: "Send Email",
          onClick: () => {
            // TODO: Implement send email
            console.log("Send invoice email:", invoice.id);
          },
          icon: <Send className="h-4 w-4" />,
        },
        {
          label: "Print/Download",
          onClick: () => {
            // TODO: Implement print/download
            console.log("Print invoice:", invoice.id);
          },
          icon: <Printer className="h-4 w-4" />,
        }
      );
    }

    // Add utility actions
    actions.push(
      {
        label: "Duplicate",
        onClick: () => router.push(`/sales/invoices/new?duplicate=${invoice.id}`),
        icon: <Copy className="h-4 w-4" />,
      },
      {
        label: "Delete",
        onClick: () => handleDelete(invoice.id, invoice.invoiceNumber),
        icon: <Trash2 className="h-4 w-4" />,
        variant: "destructive" as const,
      }
    );

    return actions;
  }, [router, isClient, handleSendInvoice, handleRetryEtims, handleDelete]);

  if (!isLoading && (!invoices || invoices.items.length === 0)) {
    return (
      <>
        <ModuleHeader
          title="All Invoices"
          search={{
            placeholder: "Search in Invoices",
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
            icon={isClient ? <FileText className="h-16 w-16 text-muted-foreground" /> : undefined}
            title="No invoices yet"
            description="Create your first invoice to start tracking accounts receivable."
            primaryAction={{
              label: "New Invoice",
              onClick: () => router.push("/sales/invoices/new"),
              icon: isClient ? <Plus className="h-4 w-4" /> : undefined,
            }}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <ModuleHeader
        title="All Invoices"
        search={{
          placeholder: "Search in Invoices",
          value: search,
          onChange: setSearch,
          shortcut: "/",
        }}
        filters={[statusOptions]}
        actions={actions}
        breadcrumbs={breadcrumbs}
        stats={[
          {
            label: "Total Invoices",
            value: invoices?.total || 0,
          },
        ]}
      />
      <div className="p-6">
        <DataTable
          columns={columns}
          data={invoices?.items || []}
          isLoading={isLoading}
          pagination={{
            page: invoices?.page || page,
            pageSize: invoices?.limit || limit,
            total: invoices?.total || 0,
            totalPages: invoices?.totalPages || 0,
            onPageChange: setPage,
            onPageSizeChange: () => {},
          }}
          rowActions={getRowActions}
        />
      </div>

      {/* Confirmation Dialog */}
      {confirmDialog.type && (
        <ConfirmDialog
          open={confirmDialog.open}
          onClose={closeConfirmDialog}
          onConfirm={handleConfirm}
          {...getDialogConfig()}
        />
      )}
    </>
  );
}



