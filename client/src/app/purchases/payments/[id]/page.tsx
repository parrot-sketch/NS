"use client";

import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { usePayment } from "@/features/purchases/hooks/usePayment";
import { format } from "date-fns";
import { CreditCard, Building2, DollarSign, FileText, Calendar, User } from "lucide-react";
import Button from "@/components/ui/Button";

export default function PaymentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const paymentId = params.id as string;

  const { payment, isLoading, error } = usePayment({ paymentId });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading payment details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !payment) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-error mb-4">Failed to load payment details</p>
            <Button variant="outline" onClick={() => router.push("/purchases/payments")}>
              Back to Payments
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const paymentMethodLabels: Record<string, string> = {
    ACH: "ACH Payment",
    CHECK: "Check",
    MANUAL: "Manual / Offline",
    OFFLINE: "Offline Payment",
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              {payment.paymentNumber}
            </h1>
            <p className="text-muted-foreground">
              Payment Details
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => router.push("/purchases/payments")}>
              Back to Payments
            </Button>
          </div>
        </div>

        {/* Information Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              Payment Information
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Payment Number</p>
                <p className="font-medium">{payment.paymentNumber}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="font-medium text-lg">${payment.amount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Payment Method</p>
                <p className="font-medium">
                  {paymentMethodLabels[payment.paymentMethod] || payment.paymentMethod}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Payment Date</p>
                <p className="font-medium">
                  {format(new Date(payment.paymentDate), "MMM dd, yyyy")}
                </p>
              </div>
              {payment.referenceNumber && (
                <div>
                  <p className="text-sm text-muted-foreground">Reference Number</p>
                  <p className="font-medium">{payment.referenceNumber}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Bill Information
            </h3>
            <div className="space-y-3">
              {payment.bill && (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground">Bill Number</p>
                    <p className="font-medium">{payment.bill.billNumber}</p>
                  </div>
                  {payment.bill.supplier && (
                    <div>
                      <p className="text-sm text-muted-foreground">Vendor</p>
                      <p className="font-medium">{payment.bill.supplier.displayName}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">Bill Total</p>
                    <p className="font-medium">${payment.bill.totalAmount.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Paid Amount</p>
                    <p className="font-medium">${payment.bill.paidAmount.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        payment.bill.status === "PAID"
                          ? "bg-green-100 text-green-800"
                          : payment.bill.status === "PARTIALLY_PAID"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {payment.bill.status}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Created By
            </h3>
            <div className="space-y-3">
              {payment.createdBy && (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">
                      {payment.createdBy.firstName} {payment.createdBy.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{payment.createdBy.email}</p>
                  </div>
                </>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Created At</p>
                <p className="font-medium">
                  {format(new Date(payment.createdAt), "MMM dd, yyyy HH:mm")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        {payment.notes && (
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4">Notes</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{payment.notes}</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}



