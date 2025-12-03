"use client";

import { useParams, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import { useDispatchById } from "@/features/dispatch/hooks/useDispatches";
import { ModuleHeader } from "@/components/layout";
import { Package, Edit, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useDeleteDispatch } from "@/features/dispatch/hooks/useDispatches";

export default function DispatchDetailPage() {
  const params = useParams();
  const router = useRouter();
  const dispatchId = params.id as string;
  const { data: dispatch, isLoading } = useDispatchById(dispatchId);
  const deleteMutation = useDeleteDispatch();

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Dispatch", href: "/dispatch" },
    { label: dispatch?.dispatchNumber || "Loading...", href: `/dispatch/${dispatchId}` },
  ];

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this dispatch?")) {
      try {
        await deleteMutation.mutateAsync(dispatchId);
        router.push("/dispatch");
      } catch (error) {
        console.error("Failed to delete dispatch:", error);
      }
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center p-8">
          <div className="text-muted-foreground">Loading dispatch...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (!dispatch) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
            Dispatch not found
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <ModuleHeader
          title={dispatch.dispatchNumber}
          description={`Dispatch for ${dispatch.salesOrderNumber}`}
          breadcrumbs={breadcrumbs}
          actionButtons={[
            {
              label: "Edit",
              icon: Edit,
              onClick: () => router.push(`/dispatch/${dispatchId}/edit`),
              variant: "outline",
            },
            {
              label: "Delete",
              icon: Trash2,
              onClick: handleDelete,
              variant: "destructive",
            },
          ]}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-6">
            <h3 className="mb-4 text-lg font-semibold">Dispatch Information</h3>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Dispatch Number</dt>
                <dd className="mt-1 text-sm font-medium">{dispatch.dispatchNumber}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Sales Order</dt>
                <dd className="mt-1">
                  <button
                    onClick={() => router.push(`/sales/orders/${dispatch.salesOrderId}`)}
                    className="text-sm text-primary hover:underline"
                  >
                    {dispatch.salesOrderNumber}
                  </button>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Customer</dt>
                <dd className="mt-1 text-sm">{dispatch.customerName}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Status</dt>
                <dd className="mt-1">
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    {dispatch.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Dispatch Date</dt>
                <dd className="mt-1 text-sm">
                  {dispatch.dispatchDate
                    ? new Date(dispatch.dispatchDate).toLocaleDateString()
                    : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Shipped Date</dt>
                <dd className="mt-1 text-sm">
                  {dispatch.shippedDate
                    ? new Date(dispatch.shippedDate).toLocaleDateString()
                    : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Delivered Date</dt>
                <dd className="mt-1 text-sm">
                  {dispatch.deliveredDate
                    ? new Date(dispatch.deliveredDate).toLocaleDateString()
                    : "-"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-border bg-card p-6">
            <h3 className="mb-4 text-lg font-semibold">Shipping Information</h3>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Carrier</dt>
                <dd className="mt-1 text-sm">{dispatch.carrier || "-"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Tracking Number</dt>
                <dd className="mt-1 font-mono text-sm">{dispatch.trackingNumber || "-"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Shipping Method</dt>
                <dd className="mt-1 text-sm">{dispatch.shippingMethod || "-"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Shipping Cost</dt>
                <dd className="mt-1 text-sm">
                  {dispatch.shippingCost ? `$${dispatch.shippingCost.toFixed(2)}` : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Delivery Contact</dt>
                <dd className="mt-1 text-sm">{dispatch.deliveryContact || "-"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Delivery Phone</dt>
                <dd className="mt-1 text-sm">{dispatch.deliveryPhone || "-"}</dd>
              </div>
            </dl>
          </div>
        </div>

        {dispatch.deliveryAddress && (
          <div className="rounded-lg border border-border bg-card p-6">
            <h3 className="mb-4 text-lg font-semibold">Delivery Address</h3>
            <div className="text-sm">
              {Object.entries(dispatch.deliveryAddress)
                .filter(([_, value]) => value)
                .map(([key, value]) => (
                  <div key={key} className="capitalize">
                    {key.replace(/([A-Z])/g, " $1").trim()}: {String(value)}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="mb-4 text-lg font-semibold">Dispatch Items</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="px-4 py-2 text-left text-sm font-medium">Product</th>
                  <th className="px-4 py-2 text-left text-sm font-medium">SKU</th>
                  <th className="px-4 py-2 text-right text-sm font-medium">Quantity</th>
                  <th className="px-4 py-2 text-right text-sm font-medium">Unit Price</th>
                  <th className="px-4 py-2 text-right text-sm font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {dispatch.items.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="px-4 py-2 text-sm">{item.productName}</td>
                    <td className="px-4 py-2 text-sm text-muted-foreground">{item.productSku}</td>
                    <td className="px-4 py-2 text-right text-sm">{item.quantity}</td>
                    <td className="px-4 py-2 text-right text-sm">${item.unitPrice.toFixed(2)}</td>
                    <td className="px-4 py-2 text-right text-sm font-medium">
                      ${(item.quantity * item.unitPrice).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {(dispatch.notes || dispatch.internalNotes) && (
          <div className="rounded-lg border border-border bg-card p-6">
            <h3 className="mb-4 text-lg font-semibold">Notes</h3>
            <div className="space-y-4">
              {dispatch.notes && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Notes</dt>
                  <dd className="mt-1 text-sm">{dispatch.notes}</dd>
                </div>
              )}
              {dispatch.internalNotes && (
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Internal Notes</dt>
                  <dd className="mt-1 text-sm">{dispatch.internalNotes}</dd>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

