/**
 * Invoice Payment Page
 * Record a payment for an invoice
 */

"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useInvoice } from "@/features/sales/hooks/useInvoice";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invoiceService } from "@/services/invoiceService";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { ArrowLeft, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";

export default function InvoicePaymentPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const invoiceId = params.id as string;
  const returnTo = searchParams.get("returnTo");

  const { invoice, isLoading } = useInvoice({ id: invoiceId });
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    amount: "",
    paymentDate: new Date().toISOString().split("T")[0],
    paymentMethod: "CHECK" as "ACH" | "CHECK" | "MANUAL" | "OFFLINE",
    referenceNumber: "",
    notes: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const balance = invoice ? invoice.totalAmount - invoice.paidAmount : 0;

  const paymentMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await invoiceService.recordPayment(invoiceId, {
        amount: parseFloat(data.amount),
        paymentDate: data.paymentDate,
        paymentMethod: data.paymentMethod,
        referenceNumber: data.referenceNumber || undefined,
        notes: data.notes || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoice", invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["invoice-payments", invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success("Payment recorded successfully");
      if (returnTo) {
        router.push(returnTo);
      } else {
        router.push(`/sales/invoices/${invoiceId}`);
      }
    },
    onError: (error: any) => {
      toast.error("Failed to record payment", {
        description: error.message || "An error occurred",
      });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Validation
    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      setErrors({ amount: "Payment amount must be greater than 0" });
      return;
    }

    if (amount > balance) {
      setErrors({ amount: `Payment amount cannot exceed balance of $${balance.toFixed(2)}` });
      return;
    }

    setIsSubmitting(true);
    try {
      await paymentMutation.mutateAsync(formData);
    } catch (error) {
      // Error handled in mutation
    } finally {
      setIsSubmitting(false);
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Invoices", href: "/sales/invoices" },
    { label: invoice?.invoiceNumber || "Invoice", href: `/sales/invoices/${invoiceId}` },
    { label: "Record Payment" },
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

  if (!invoice) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="text-error">Invoice not found</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Record Payment"
        subtitle={`Invoice ${invoice.invoiceNumber} • Balance: $${balance.toFixed(2)}`}
        breadcrumbs={breadcrumbs}
        primaryActions={[
          {
            label: "Back",
            icon: ArrowLeft,
            onClick: () => router.back(),
            variant: "outline",
          },
        ]}
      />

      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Invoice Summary */}
            <div className="bg-card border border-border rounded-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Invoice Summary</h2>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Amount:</span>
                  <span className="font-medium">${invoice.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Paid Amount:</span>
                  <span className="font-medium">${invoice.paidAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border">
                  <span className="font-semibold">Balance:</span>
                  <span className="text-lg font-bold text-warning">${balance.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payment Details */}
            <div className="bg-card border border-border rounded-lg p-6 space-y-4">
              <h2 className="text-lg font-semibold">Payment Details</h2>

              {/* Amount */}
              <div>
                <label htmlFor="amount" className="block text-sm font-medium mb-1">
                  Payment Amount <span className="text-error">*</span>
                </label>
                <input
                  type="number"
                  id="amount"
                  min="0.01"
                  max={balance}
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className={cn(
                    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                    errors.amount && "border-error focus:ring-error/40"
                  )}
                  placeholder={`Max: $${balance.toFixed(2)}`}
                  disabled={isSubmitting}
                  required
                />
                {errors.amount && (
                  <p className="mt-1 text-sm text-error">{errors.amount}</p>
                )}
              </div>

              {/* Payment Date */}
              <div>
                <label htmlFor="paymentDate" className="block text-sm font-medium mb-1">
                  Payment Date <span className="text-error">*</span>
                </label>
                <input
                  type="date"
                  id="paymentDate"
                  value={formData.paymentDate}
                  onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                  required
                />
              </div>

              {/* Payment Method */}
              <div>
                <label htmlFor="paymentMethod" className="block text-sm font-medium mb-1">
                  Payment Method <span className="text-error">*</span>
                </label>
                <select
                  id="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      paymentMethod: e.target.value as "ACH" | "CHECK" | "MANUAL" | "OFFLINE",
                    })
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                  required
                >
                  <option value="ACH">ACH</option>
                  <option value="CHECK">Check</option>
                  <option value="MANUAL">Manual</option>
                  <option value="OFFLINE">Offline</option>
                </select>
              </div>

              {/* Reference Number */}
              <div>
                <label htmlFor="referenceNumber" className="block text-sm font-medium mb-1">
                  Reference Number
                </label>
                <input
                  type="text"
                  id="referenceNumber"
                  value={formData.referenceNumber}
                  onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Check number, transaction ID, etc."
                  disabled={isSubmitting}
                />
              </div>

              {/* Notes */}
              <div>
                <label htmlFor="notes" className="block text-sm font-medium mb-1">
                  Notes
                </label>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  rows={3}
                  placeholder="Additional notes about this payment"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                <DollarSign className="h-4 w-4 mr-2" />
                {isSubmitting ? "Recording..." : "Record Payment"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

