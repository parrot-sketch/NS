/**
 * Invoice Details Page
 */

"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useInvoice } from "@/features/sales/hooks/useInvoice";
import { Edit, Trash2, DollarSign, Plus, Calendar, Send, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "@/services/invoiceService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invoiceService } from "@/services/invoiceService";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { toast } from "sonner";

const STATUS_COLORS: Record<InvoiceStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  SENT: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  PARTIALLY_PAID: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  PAID: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  OVERDUE: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  CANCELLED: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function InvoiceDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;

  const { invoice, isLoading, error, deleteInvoice, isDeleting } = useInvoice({
    id: invoiceId,
  });
  const queryClient = useQueryClient();

  // Fetch payments for this invoice
  const { data: payments, isLoading: isLoadingPayments } = useQuery({
    queryKey: ["invoice-payments", invoiceId],
    queryFn: async () => {
      return await invoiceService.getInvoicePayments(invoiceId);
    },
    enabled: !!invoiceId,
    staleTime: 2 * 60 * 1000,
  });

  const invoicePayments = payments || [];
  const totalPaid = invoicePayments.reduce((sum, p) => sum + p.amount, 0);
  const balance = invoice ? invoice.totalAmount - invoice.paidAmount : 0;
  const canRecordPayment = invoice && balance > 0 && invoice.status !== "PAID" && invoice.status !== "CANCELLED";
  const canSendInvoice = invoice && invoice.status === "DRAFT";
  const canRetryEtims = invoice && invoice.etimsStatus === "FAILED";

  // Dialog state
  const [sendInvoiceDialogOpen, setSendInvoiceDialogOpen] = useState(false);
  const [retryEtimsDialogOpen, setRetryEtimsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Send Invoice mutation (changes status to SENT, which triggers ETIMS)
  const sendInvoiceMutation = useMutation({
    mutationFn: async () => {
      return await invoiceService.updateInvoiceStatus(invoiceId, "SENT");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices", invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setSendInvoiceDialogOpen(false);
      toast.success("Invoice sent successfully. ETIMS submission in progress...");
    },
    onError: (error: Error) => {
      toast.error(`Failed to send invoice: ${error.message}`);
    },
  });

  // Retry ETIMS submission mutation
  const retryEtimsMutation = useMutation({
    mutationFn: async () => {
      return await invoiceService.submitToEtims(invoiceId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices", invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setRetryEtimsDialogOpen(false);
      toast.success("ETIMS submission retried. Please check status shortly.");
    },
    onError: (error: Error) => {
      toast.error(`Failed to retry ETIMS submission: ${error.message}`);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      await deleteInvoice();
    },
    onSuccess: () => {
      setDeleteDialogOpen(false);
      router.push("/sales/invoices");
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete invoice: ${error.message}`);
    },
  });

  const handleSendInvoice = () => {
    setSendInvoiceDialogOpen(true);
  };

  const handleRetryEtims = () => {
    setRetryEtimsDialogOpen(true);
  };

  const handleDelete = () => {
    setDeleteDialogOpen(true);
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Invoices", href: "/sales/invoices" },
    { label: invoice?.invoiceNumber || "Invoice Details" },
  ];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading invoice...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !invoice) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="text-error">
            {error ? `Error: ${error.message}` : "Invoice not found"}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title={`Invoice ${invoice.invoiceNumber}`}
        subtitle={`Created on ${new Date(invoice.createdAt).toLocaleDateString()}`}
        breadcrumbs={breadcrumbs}
        primaryActions={[
          {
            label: "Send Invoice",
            icon: Send,
            onClick: handleSendInvoice,
            variant: "primary",
            disabled: !canSendInvoice || sendInvoiceMutation.isPending,
          },
          {
            label: "Retry ETIMS",
            icon: RefreshCw,
            onClick: handleRetryEtims,
            variant: "outline",
            disabled: !canRetryEtims || retryEtimsMutation.isPending,
          },
          {
            label: "Record Payment",
            icon: DollarSign,
            onClick: () => router.push(`/sales/invoices/${invoiceId}/payment`),
            variant: "outline",
            disabled: !canRecordPayment,
          },
          {
            label: "Edit",
            icon: Edit,
            onClick: () => router.push(`/sales/invoices/${invoiceId}/edit`),
            variant: "outline",
            disabled: invoice?.status !== "DRAFT",
          },
          {
            label: "Delete",
            icon: Trash2,
            onClick: handleDelete,
            variant: "outline",
            disabled: isDeleting,
          },
        ]}
      />

      {/* Send Invoice Confirmation Dialog */}
      <ConfirmDialog
        open={sendInvoiceDialogOpen}
        onClose={() => setSendInvoiceDialogOpen(false)}
        onConfirm={async () => {
          await sendInvoiceMutation.mutateAsync();
        }}
        title="Send Invoice"
        description="Are you sure you want to send this invoice? This will finalize it and automatically submit it to ETIMS for tax compliance."
        confirmLabel="Send Invoice"
        cancelLabel="Cancel"
        variant="info"
        isLoading={sendInvoiceMutation.isPending}
      />

      {/* Retry ETIMS Confirmation Dialog */}
      <ConfirmDialog
        open={retryEtimsDialogOpen}
        onClose={() => setRetryEtimsDialogOpen(false)}
        onConfirm={async () => {
          await retryEtimsMutation.mutateAsync();
        }}
        title="Retry ETIMS Submission"
        description="This will retry submitting the invoice to ETIMS. Do you want to continue?"
        confirmLabel="Retry Submission"
        cancelLabel="Cancel"
        variant="warning"
        isLoading={retryEtimsMutation.isPending}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={() => deleteMutation.mutateAsync()}
        title="Delete Invoice"
        description={`Are you sure you want to delete invoice ${invoice?.invoiceNumber}? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="destructive"
        isLoading={deleteMutation.isPending || isDeleting}
      />

      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Invoice Information */}
          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-semibold">Invoice Information</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <div className="text-sm text-muted-foreground">Invoice Number</div>
                <div className="text-base font-medium">{invoice.invoiceNumber}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Status</div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium mt-1",
                    STATUS_COLORS[invoice.status]
                  )}
                >
                  {invoice.status.replace("_", " ")}
                </span>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Customer</div>
                <div className="text-base font-medium">
                  {invoice.customer?.displayName || invoice.customer?.companyName || "-"}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Invoice Date</div>
                <div className="text-base font-medium">
                  {new Date(invoice.invoiceDate).toLocaleDateString()}
                </div>
              </div>
              {invoice.dueDate && (
                <div>
                  <div className="text-sm text-muted-foreground">Due Date</div>
                  <div className="text-base font-medium">
                    {new Date(invoice.dueDate).toLocaleDateString()}
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm text-muted-foreground">Total Amount</div>
                <div className="text-lg font-semibold">${invoice.totalAmount.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Paid Amount</div>
                <div className="text-base font-medium">${invoice.paidAmount.toFixed(2)}</div>
              </div>
              {invoice.etimsStatus && (
                <div>
                  <div className="text-sm text-muted-foreground">ETIMS Status</div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium mt-1",
                      invoice.etimsStatus === "VALIDATED" && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                      invoice.etimsStatus === "SUBMITTED" && "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
                      invoice.etimsStatus === "FAILED" && "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
                      invoice.etimsStatus === "PENDING" && "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
                      !invoice.etimsStatus && "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                    )}
                  >
                    {invoice.etimsStatus}
                  </span>
                </div>
              )}
              {invoice.etimsInvoiceId && (
                <div>
                  <div className="text-sm text-muted-foreground">ETIMS Invoice ID</div>
                  <div className="text-xs font-medium font-mono">{invoice.etimsInvoiceId}</div>
                </div>
              )}
              {invoice.etimsSubmittedAt && (
                <div>
                  <div className="text-sm text-muted-foreground">ETIMS Submitted</div>
                  <div className="text-base font-medium">
                    {new Date(invoice.etimsSubmittedAt).toLocaleString()}
                  </div>
                </div>
              )}
              {invoice.etimsErrorMessage && (
                <div className="md:col-span-2">
                  <div className="text-sm text-muted-foreground">ETIMS Error</div>
                  <div className="text-sm text-red-600 dark:text-red-400">{invoice.etimsErrorMessage}</div>
                </div>
              )}
              <div>
                <div className="text-sm text-muted-foreground">Balance</div>
                <div className={cn(
                  "text-base font-medium",
                  balance > 0 ? "text-warning" : "text-success"
                )}>
                  ${balance.toFixed(2)}
                </div>
              </div>
              {invoice.etimsStatus && (
                <div>
                  <div className="text-sm text-muted-foreground">ETIMS Status</div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium mt-1",
                      invoice.etimsStatus === "VALIDATED" && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                      invoice.etimsStatus === "SUBMITTED" && "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
                      invoice.etimsStatus === "FAILED" && "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
                      invoice.etimsStatus === "PENDING" && "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    )}
                  >
                    {invoice.etimsStatus}
                  </span>
                </div>
              )}
              {invoice.etimsInvoiceId && (
                <div>
                  <div className="text-sm text-muted-foreground">ETIMS Invoice ID</div>
                  <div className="text-xs font-medium font-mono">{invoice.etimsInvoiceId}</div>
                </div>
              )}
              {invoice.etimsSubmittedAt && (
                <div>
                  <div className="text-sm text-muted-foreground">ETIMS Submitted</div>
                  <div className="text-base font-medium">
                    {new Date(invoice.etimsSubmittedAt).toLocaleString()}
                  </div>
                </div>
              )}
              {invoice.etimsErrorMessage && (
                <div className="md:col-span-2">
                  <div className="text-sm text-muted-foreground">ETIMS Error</div>
                  <div className="text-sm text-red-600 dark:text-red-400">{invoice.etimsErrorMessage}</div>
                </div>
              )}
            </div>
            {invoice.notes && (
              <div>
                <div className="text-sm text-muted-foreground mb-1">Notes</div>
                <div className="text-sm text-foreground">{invoice.notes}</div>
              </div>
            )}
          </div>

          {/* Payment History */}
          {invoicePayments.length > 0 && (
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Payment History</h2>
                <span className="text-sm text-muted-foreground">
                  {invoicePayments.length} payment{invoicePayments.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="space-y-3">
                {invoicePayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => router.push(`/sales/invoices/${invoiceId}/payments/${payment.id}`)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <DollarSign className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{payment.paymentNumber}</p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(payment.paymentDate), "MMM dd, yyyy")}
                          </span>
                          <span>•</span>
                          <span>{payment.paymentMethod}</span>
                          {payment.referenceNumber && (
                            <>
                              <span>•</span>
                              <span>Ref: {payment.referenceNumber}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-foreground">${payment.amount.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Record Payment CTA */}
          {canRecordPayment && (
            <div className="bg-info/5 border-l-4 border-info rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Outstanding Balance</h3>
                  <p className="text-sm text-muted-foreground">
                    This invoice has an outstanding balance of ${balance.toFixed(2)}. Record a payment to update the invoice status.
                  </p>
                </div>
                <Button
                  variant="primary"
                  onClick={() => router.push(`/sales/invoices/${invoiceId}/payment`)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Record Payment
                </Button>
              </div>
            </div>
          )}

          {/* Invoice Items */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-lg font-semibold mb-4">Invoice Items</h2>
            {invoice.items.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Product
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                        Quantity
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                        Unit Price
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item) => (
                      <tr key={item.id} className="border-b border-border last:border-0">
                        <td className="py-3 px-4">
                          <div>
                            <div className="font-medium">
                              {item.product?.name || "Unknown Product"}
                            </div>
                            {item.product?.sku && (
                              <div className="text-sm text-muted-foreground">
                                SKU: {item.product.sku}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="text-right py-3 px-4">{item.quantity}</td>
                        <td className="text-right py-3 px-4">${item.unitPrice.toFixed(2)}</td>
                        <td className="text-right py-3 px-4 font-medium">
                          ${item.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3} className="text-right py-3 px-4 font-semibold">
                        Total:
                      </td>
                      <td className="text-right py-3 px-4 text-lg font-semibold">
                        ${invoice.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No items in this invoice
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}



