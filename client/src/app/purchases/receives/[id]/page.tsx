"use client";

import { useParams } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useReceive } from "@/features/purchases/hooks/useReceive";
import { format } from "date-fns";
import { FileCheck, Package, Calendar, User, FileText, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { billService } from "@/services/billService";

export default function ReceiveDetailPage() {
  const params = useParams();
  const router = useRouter();
  const receiveId = params.id as string;

  const { receive, isLoading, error } = useReceive({ receiveId });

  // Check if bill already exists for this receive's order
  const { data: billsResponse } = useQuery({
    queryKey: ["bills", "order", receive?.orderId],
    queryFn: async () => {
      if (!receive?.orderId) return null;
      return await billService.getBills({ orderId: receive.orderId, limit: 10 });
    },
    enabled: !!receive?.orderId && receive.status === "COMPLETED",
    staleTime: 2 * 60 * 1000,
  });

  const existingBills = billsResponse?.bills || [];
  const hasBill = existingBills.length > 0;
  const canCreateBill = receive?.status === "COMPLETED" && receive?.orderId && !hasBill;

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading receive details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !receive) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-error mb-4">Failed to load receive details</p>
            <Button variant="outline" onClick={() => router.push("/purchases/receives")}>
              Back to Receives
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              {receive.receiveNumber}
            </h1>
            <p className="text-muted-foreground">
              Purchase Receive Details
            </p>
          </div>
          <div className="flex gap-3">
            {canCreateBill && (
              <Button
                variant="primary"
                onClick={() => router.push(`/purchases/bills/new?orderId=${receive.orderId}`)}
              >
                <FileText className="h-4 w-4 mr-2" />
                Create Bill
              </Button>
            )}
            {hasBill && (
              <Button
                variant="outline"
                onClick={() => router.push(`/purchases/bills/${existingBills[0].id}`)}
              >
                <FileText className="h-4 w-4 mr-2" />
                View Bill
              </Button>
            )}
            <Button variant="outline" onClick={() => router.push("/purchases/receives")}>
              Back to Receives
            </Button>
          </div>
        </div>

        {/* Status Badge and Actions */}
        <div className="flex items-center justify-between">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              receive.status === "COMPLETED"
                ? "bg-green-100 text-green-800"
                : receive.status === "PENDING"
                ? "bg-yellow-100 text-yellow-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {receive.status}
          </span>
          {canCreateBill && (
            <div className="bg-info/5 border-l-4 border-info rounded-lg p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-info" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Ready to create bill
                  </p>
                  <p className="text-xs text-muted-foreground">
                    This receive is complete. Create a bill to record what you owe the vendor.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => router.push(`/purchases/bills/new?orderId=${receive.orderId}`)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Create Bill
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Information Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-primary" />
              Receive Information
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Receive Number</p>
                <p className="font-medium">{receive.receiveNumber}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Purchase Order</p>
                <p className="font-medium">
                  {receive.order?.orderNumber || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Receive Date</p>
                <p className="font-medium">
                  {format(new Date(receive.receiveDate), "MMM dd, yyyy")}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Created By
            </h3>
            <div className="space-y-3">
              {receive.createdBy && (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">
                      {receive.createdBy.firstName} {receive.createdBy.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{receive.createdBy.email}</p>
                  </div>
                </>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Created At</p>
                <p className="font-medium">
                  {format(new Date(receive.createdAt), "MMM dd, yyyy HH:mm")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            Received Items ({receive.items.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Product</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Ordered</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Received</th>
                  <th className="text-right p-3 text-sm font-medium text-muted-foreground">Unit Price</th>
                </tr>
              </thead>
              <tbody>
                {receive.items.map((item) => (
                  <tr key={item.id} className="border-b border-border">
                    <td className="p-3">
                      <div>
                        <div className="font-medium">{item.product?.name || "N/A"}</div>
                        {item.product?.sku && (
                          <div className="text-xs text-muted-foreground">SKU: {item.product.sku}</div>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-right">{item.quantityOrdered}</td>
                    <td className="p-3 text-right font-medium">{item.quantityReceived}</td>
                    <td className="p-3 text-right">${item.unitPrice.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Notes */}
        {receive.notes && (
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4">Notes</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{receive.notes}</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}



