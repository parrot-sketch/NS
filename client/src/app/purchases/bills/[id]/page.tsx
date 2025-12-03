"use client";

import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useBill } from "@/features/purchases/hooks/useBill";
import { usePayments } from "@/features/purchases/hooks/usePayments";
import { cn } from "@/lib/utils";
import { DollarSign, Plus, FileText, Calendar } from "lucide-react";
import Button from "@/components/ui/Button";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  UNPAID: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  PARTIALLY_PAID: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  PAID: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  OVERDUE: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  CANCELLED: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function BillDetailPage() {
  const params = useParams();
  const router = useRouter();
  const billId = params.id as string;

  const { bill, isLoading, error } = useBill({ billId });

  // Fetch payments for this bill
  const { payments: paymentsResponse } = usePayments({
    params: { billId, limit: 100, sortBy: "paymentDate", sortOrder: "desc" },
    enabled: !!billId,
  });

  const payments = paymentsResponse?.items || [];
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const balance = bill ? bill.totalAmount - bill.paidAmount : 0;
  const canMakePayment = bill && balance > 0 && bill.status !== "PAID" && bill.status !== "CANCELLED";

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading bill...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !bill) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="text-error">Error loading bill: {error?.message || "Bill not found"}</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto px-6 py-8 max-w-5xl">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">{bill.billNumber}</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Created {new Date(bill.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {canMakePayment && (
                <Button
                  variant="primary"
                  onClick={() => router.push(`/purchases/payments/new?billId=${billId}`)}
                >
                  <DollarSign className="h-4 w-4 mr-2" />
                  Make Payment
                </Button>
              )}
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-3 py-1 text-sm font-medium",
                  STATUS_COLORS[bill.status]
                )}
              >
                {bill.status.replace("_", " ")}
              </span>
            </div>
          </div>

          {/* Bill Information */}
          <div className="bg-card rounded-lg border border-border p-6 space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Bill Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Vendor</p>
                <p className="font-medium">{bill.supplierName || bill.supplier?.displayName || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Bill Date</p>
                <p className="font-medium">{new Date(bill.billDate).toLocaleDateString()}</p>
              </div>
              {bill.dueDate && (
                <div>
                  <p className="text-sm text-muted-foreground">Due Date</p>
                  <p className="font-medium">{new Date(bill.dueDate).toLocaleDateString()}</p>
                </div>
              )}
              {bill.paymentTerms && (
                <div>
                  <p className="text-sm text-muted-foreground">Payment Terms</p>
                  <p className="font-medium">{bill.paymentTerms}</p>
                </div>
              )}
              {bill.orderNumber && (
                <div>
                  <p className="text-sm text-muted-foreground">Purchase Order</p>
                  <p className="font-medium">{bill.orderNumber}</p>
                </div>
              )}
            </div>
          </div>

          {/* Items */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Items</h2>
            <div className="space-y-2">
              {bill.items.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{item.productName || "Unknown Product"}</p>
                    <p className="text-sm text-muted-foreground">
                      Qty: {item.quantity} × ${item.unitPrice.toFixed(2)}
                      {item.discount && item.discount > 0 && ` - Discount: $${item.discount.toFixed(2)}`}
                      {item.taxRate && item.taxRate > 0 && ` + Tax: ${item.taxRate}%`}
                    </p>
                  </div>
                  <p className="font-medium">${item.amount.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Summary</h2>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal:</span>
                <span className="font-medium">${bill.subtotal.toFixed(2)}</span>
              </div>
              {bill.discount && bill.discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Discount:</span>
                  <span className="font-medium">${bill.discount.toFixed(2)}</span>
                </div>
              )}
              {bill.adjustment && bill.adjustment !== 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Adjustment:</span>
                  <span className="font-medium">${bill.adjustment.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-border">
                <span className="font-semibold">Total:</span>
                <span className="text-lg font-bold">${bill.totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm pt-2">
                <span className="text-muted-foreground">Paid:</span>
                <span className="font-medium">${bill.paidAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Balance:</span>
                <span className={cn(
                  "font-medium",
                  balance > 0 ? "text-warning" : "text-success"
                )}>
                  ${balance.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment History */}
          {payments.length > 0 && (
            <div className="bg-card rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-foreground">Payment History</h2>
                <span className="text-sm text-muted-foreground">
                  {payments.length} payment{payments.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="space-y-3">
                {payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => router.push(`/purchases/payments/${payment.id}`)}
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

          {/* Make Payment CTA */}
          {canMakePayment && (
            <div className="bg-info/5 border-l-4 border-info rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-foreground mb-1">Outstanding Balance</h3>
                  <p className="text-sm text-muted-foreground">
                    This bill has an outstanding balance of ${balance.toFixed(2)}. Record a payment to update the bill status.
                  </p>
                </div>
                <Button
                  variant="primary"
                  onClick={() => router.push(`/purchases/payments/new?billId=${billId}`)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Make Payment
                </Button>
              </div>
            </div>
          )}

          {/* Notes */}
          {(bill.notes || bill.customerNotes || bill.termsConditions) && (
            <div className="bg-card rounded-lg border border-border p-6 space-y-4">
              {bill.notes && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">Notes</h3>
                  <p className="text-sm text-muted-foreground">{bill.notes}</p>
                </div>
              )}
              {bill.customerNotes && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">Customer Notes</h3>
                  <p className="text-sm text-muted-foreground">{bill.customerNotes}</p>
                </div>
              )}
              {bill.termsConditions && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">Terms & Conditions</h3>
                  <p className="text-sm text-muted-foreground">{bill.termsConditions}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

