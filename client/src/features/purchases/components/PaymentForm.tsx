/**
 * Payment Form Component
 * Clean, minimal form for recording payments made to vendors
 * Based on Zoho Inventory design
 */

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Building2, DollarSign, FileText } from "lucide-react";
import { paymentService, type CreatePaymentData, PaymentMethod } from "@/services/paymentService";
import { billService, type Bill } from "@/services/billService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Link from "next/link";

export interface PaymentFormProps {
  paymentId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const PAYMENT_METHODS = [
  { value: PaymentMethod.ACH, label: "ACH Payment" },
  { value: PaymentMethod.CHECK, label: "Check" },
  { value: PaymentMethod.MANUAL, label: "Manual / Offline" },
  { value: PaymentMethod.OFFLINE, label: "Offline Payment" },
];

export default function PaymentForm({ paymentId, onSuccess, onCancel }: PaymentFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const billIdFromQuery = searchParams.get("billId");
  const isBillLocked = !!billIdFromQuery && !paymentId;

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    billId: string;
    amount: number;
    paymentDate: string;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
    notes: string;
  }>({
    billId: billIdFromQuery || "",
    amount: 0,
    paymentDate: new Date().toISOString().split("T")[0],
    paymentMethod: PaymentMethod.ACH,
    referenceNumber: "",
    notes: "",
  });

  // If a billId is provided in the query string, prefer it as the initial selection
  useEffect(() => {
    if (billIdFromQuery && !formData.billId) {
      setFormData((prev) => ({
        ...prev,
        billId: billIdFromQuery,
        // Reset amount so auto-fill from selected bill can apply
        amount: 0,
      }));
    }
  }, [billIdFromQuery, formData.billId]);

  // Fetch unpaid bills
  const { data: billsResponse, isLoading: isLoadingBills } = useQuery({
    queryKey: ["bills", "unpaid"],
    queryFn: async () => {
      const response = await billService.getBills({
        status: "UNPAID",
        limit: 100,
      });
      return response;
    },
    staleTime: 2 * 60 * 1000,
  });

  const unpaidBills = useMemo(() => {
    if (!billsResponse) return [];
    if ("items" in billsResponse && Array.isArray(billsResponse.items)) {
      return billsResponse.items.filter(
        (bill: any) => bill.status === "UNPAID" || bill.status === "PARTIALLY_PAID"
      );
    }
    return [];
  }, [billsResponse]);

  // Fetch selected bill details
  const { data: selectedBill } = useQuery({
    queryKey: ["bill", formData.billId],
    queryFn: async () => {
      if (!formData.billId) return null;
      return await billService.getBillById(formData.billId);
    },
    enabled: !!formData.billId,
    staleTime: 2 * 60 * 1000,
  });

  // Calculate bill balance
  const billBalance = useMemo(() => {
    if (!selectedBill) return 0;
    return selectedBill.totalAmount - selectedBill.paidAmount;
  }, [selectedBill]);

  // Auto-set amount to balance when bill is selected
  useEffect(() => {
    if (selectedBill && formData.billId && formData.amount === 0) {
      setFormData((prev) => ({
        ...prev,
        amount: billBalance,
      }));
    }
  }, [selectedBill, billBalance, formData.billId]);

  // Load payment data if editing
  const { data: payment, isLoading: isLoadingPayment } = useQuery({
    queryKey: ["payment", paymentId],
    queryFn: async () => {
      if (!paymentId) return null;
      return await paymentService.getPaymentById(paymentId);
    },
    enabled: !!paymentId,
    staleTime: 5 * 60 * 1000,
  });

  // Update form when payment loads
  useEffect(() => {
    if (payment) {
      setFormData({
        billId: payment.billId,
        amount: payment.amount,
        paymentDate: new Date(payment.paymentDate).toISOString().split("T")[0],
        paymentMethod: payment.paymentMethod,
        referenceNumber: payment.referenceNumber || "",
        notes: payment.notes || "",
      });
    }
  }, [payment]);

  // Validation
  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.billId) {
      newErrors.billId = "Bill is required";
    }

    if (!formData.amount || formData.amount <= 0) {
      newErrors.amount = "Payment amount must be greater than 0";
    }

    if (selectedBill && formData.amount > billBalance) {
      newErrors.amount = `Payment amount cannot exceed bill balance (${billBalance.toFixed(2)})`;
    }

    if (!formData.paymentDate) {
      newErrors.paymentDate = "Payment date is required";
    }

    if (!formData.paymentMethod) {
      newErrors.paymentMethod = "Payment method is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, selectedBill, billBalance]);

  // Create payment mutation
  const createMutation = useMutation({
    mutationFn: async (data: CreatePaymentData) => {
      return await paymentService.createPayment(data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["bills"] }); // Refresh bills (status updated)

      if (onSuccess) {
        onSuccess();
      } else if (returnTo) {
        window.location.href = returnTo;
      } else {
        router.push(`/purchases/payments/${data.id}`);
      }
    },
    onError: (error: any) => {
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to create payment";
      setErrors({ submit: errorMessage });
    },
  });

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!validate()) {
        return;
      }

      const paymentData: CreatePaymentData = {
        billId: formData.billId,
        amount: formData.amount,
        paymentDate: formData.paymentDate,
        paymentMethod: formData.paymentMethod,
        referenceNumber: formData.referenceNumber.trim() || undefined,
        notes: formData.notes.trim() || undefined,
      };

      createMutation.mutate(paymentData);
    },
    [formData, validate, createMutation]
  );

  const isSubmitting = createMutation.isPending;
  const isLoading = isLoadingPayment;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-foreground mb-2">
            {paymentId ? "Edit Payment" : "Record Payment"}
          </h1>
          <p className="text-muted-foreground">
            Record a payment made to a vendor for a bill
          </p>
        </div>
        {returnTo && (
          <Button variant="outline" onClick={() => router.push(returnTo)}>
            Back to Setup
          </Button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Bill Selection */}
        <FormSection title="Bill Information" description={isBillLocked ? undefined : "Select the bill to pay"}>
          <div className="grid grid-cols-1 gap-6">
            {/* Bill selector (only when not locked to a specific bill) */}
            {!isBillLocked && (
              <FormField label="Bill" htmlFor="billId" required>
                <select
                  id="billId"
                  value={formData.billId}
                  onChange={(e) => {
                    setFormData({ ...formData, billId: e.target.value, amount: 0 });
                  }}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting || isLoadingBills || !!paymentId}
                  required
                >
                  <option value="">Select a Bill</option>
                  {unpaidBills.map((bill) => {
                    const balance = bill.totalAmount - bill.paidAmount;
                    return (
                      <option key={bill.id} value={bill.id}>
                        {bill.billNumber} - {bill.supplier?.displayName || ""} - Balance: ${balance.toFixed(2)}
                      </option>
                    );
                  })}
                </select>
                {errors.billId && (
                  <p className="text-xs text-error mt-1">{errors.billId}</p>
                )}
                {unpaidBills.length === 0 && !isLoadingBills && (
                  <p className="text-xs text-muted-foreground mt-1">
                    No unpaid bills found.{" "}
                    <Link href="/purchases/bills/new" className="text-primary hover:underline">
                      Create a bill
                    </Link>
                  </p>
                )}
              </FormField>
            )}

            {/* Bill Summary */}
                {selectedBill && (
              <div className="bg-muted/30 border border-border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Bill Number:</span>
                  <span className="font-medium">{selectedBill.billNumber}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Vendor:</span>
                  <span className="font-medium">{selectedBill.supplier?.displayName || "N/A"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total Amount:</span>
                  <span className="font-medium">${selectedBill.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Paid Amount:</span>
                  <span className="font-medium">${selectedBill.paidAmount.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2">
                  <span className="text-sm font-medium">Balance Due:</span>
                  <span className="text-lg font-semibold text-primary">${billBalance.toFixed(2)}</span>
                </div>
                {selectedBill.order && (
                  <div className="flex items-center justify-between border-t border-border pt-2">
                    <span className="text-sm text-muted-foreground">Purchase Order:</span>
                    <Link
                      href={`/purchases/orders/${selectedBill.order.id}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      {selectedBill.order.orderNumber}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </FormSection>

        {/* Payment Details */}
        <FormSection title="Payment Details" description="Enter payment information">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField label="Payment Amount" htmlFor="amount" required>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <input
                  type="number"
                  id="amount"
                  min="0.01"
                  step="0.01"
                  max={billBalance}
                  value={formData.amount || ""}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    setFormData({ ...formData, amount: value });
                  }}
                  className="w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                  required
                />
              </div>
              {errors.amount && (
                <p className="text-xs text-error mt-1">{errors.amount}</p>
              )}
              {selectedBill && (
                <p className="text-xs text-muted-foreground mt-1">
                  Maximum: ${billBalance.toFixed(2)}
                </p>
              )}
            </FormField>

            <FormField label="Payment Date" htmlFor="paymentDate" required>
              <input
                type="date"
                id="paymentDate"
                value={formData.paymentDate}
                onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                disabled={isSubmitting}
                required
              />
              {errors.paymentDate && (
                <p className="text-xs text-error mt-1">{errors.paymentDate}</p>
              )}
            </FormField>

            <FormField label="Payment Method" htmlFor="paymentMethod" required>
              <select
                id="paymentMethod"
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as PaymentMethod })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                disabled={isSubmitting}
                required
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
              {errors.paymentMethod && (
                <p className="text-xs text-error mt-1">{errors.paymentMethod}</p>
              )}
            </FormField>

            <FormField 
              label="Reference Number" 
              htmlFor="referenceNumber"
              hint={formData.paymentMethod === PaymentMethod.CHECK ? "Check number" : "Transaction ID or reference"}
            >
              <input
                type="text"
                id="referenceNumber"
                value={formData.referenceNumber}
                onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                disabled={isSubmitting}
                placeholder={formData.paymentMethod === PaymentMethod.CHECK ? "Check #" : "Reference #"}
              />
            </FormField>
          </div>
        </FormSection>

        {/* Notes */}
        <FormSection title="Additional Information">
          <FormField label="Notes" htmlFor="notes">
            <textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              disabled={isSubmitting}
              placeholder="Add any notes about this payment..."
            />
          </FormField>
        </FormSection>

        {/* Error Message */}
        {errors.submit && (
          <div className="bg-error/10 border border-error rounded-lg p-4">
            <p className="text-sm text-error">{errors.submit}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-border">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (onCancel) {
                onCancel();
              } else if (returnTo) {
                router.push(returnTo);
              } else {
                router.push("/purchases/payments");
              }
            }}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <div className="flex gap-3">
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || isLoading}
              className="inline-flex items-center gap-2"
            >
              {isSubmitting ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}



