/**
 * Sales Order Details Page
 */

"use client";

import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useSalesOrder } from "@/features/sales/hooks/useSalesOrder";
import { useParams, useRouter } from "next/navigation";
import { Edit, Trash2, Package, FileText, CheckCircle2, ArrowRight, XCircle, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SalesOrderStatus } from "@/services/salesOrderService";
import { useQuery } from "@tanstack/react-query";
import { dispatchService } from "@/services/dispatchService";
import { invoiceService } from "@/services/invoiceService";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useState } from "react";

const STATUS_COLORS: Record<SalesOrderStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  PENDING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  CONFIRMED: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  IN_PROGRESS: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  SHIPPED: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  DELIVERED: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  CANCELLED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

export default function SalesOrderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const salesOrderId = params.id as string;

  const { salesOrder, isLoading, error, deleteSalesOrder, isDeleting, updateStatus, isUpdating } = useSalesOrder({
    id: salesOrderId,
  });

  // Dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<SalesOrderStatus | null>(null);

  // Fetch dispatches for this sales order
  const { data: dispatchesResponse } = useQuery({
    queryKey: ["dispatches", "sales-order", salesOrderId],
    queryFn: async () => {
      return await dispatchService.getDispatches({ salesOrderId, limit: 100 });
    },
    enabled: !!salesOrderId,
    staleTime: 2 * 60 * 1000,
  });

  // Fetch invoices for this sales order
  const { data: invoicesResponse } = useQuery({
    queryKey: ["invoices", "sales-order", salesOrderId],
    queryFn: async () => {
      return await invoiceService.getInvoices({ salesOrderId, limit: 100 });
    },
    enabled: !!salesOrderId,
    staleTime: 2 * 60 * 1000,
  });

  const dispatches = dispatchesResponse?.items || [];
  const invoices = invoicesResponse?.items || [];
  const hasDispatches = dispatches.length > 0;
  const hasInvoices = invoices.length > 0;

  // Calculate dispatch progress per item
  const itemDispatchProgress = salesOrder?.items.map((item) => {
    const dispatchedItems = dispatches.flatMap((dispatch) =>
      dispatch.items.filter((di) => di.productId === item.productId)
    );
    const totalDispatched = dispatchedItems.reduce((sum, di) => sum + di.quantity, 0);
    const progress = item.quantity > 0 ? (totalDispatched / item.quantity) * 100 : 0;
    const isFullyDispatched = totalDispatched >= item.quantity;

    return {
      itemId: item.id,
      quantityOrdered: item.quantity,
      quantityDispatched: totalDispatched,
      progress,
      isFullyDispatched,
    };
  }) || [];

  const allItemsDispatched = itemDispatchProgress.length > 0 && itemDispatchProgress.every((ip) => ip.isFullyDispatched);
  const canCreateDispatch = salesOrder && salesOrder.status !== "CANCELLED" && salesOrder.status !== "DELIVERED";
  const canCreateInvoice = salesOrder && salesOrder.status !== "CANCELLED";

  const handleDelete = async () => {
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await deleteSalesOrder();
      setDeleteDialogOpen(false);
      router.push("/sales/orders");
    } catch (error) {
      console.error("Failed to delete sales order:", error);
      setDeleteDialogOpen(false);
    }
  };

  // Get available status transitions
  const getAvailableStatusTransitions = (): SalesOrderStatus[] => {
    if (!salesOrder) return [];
    
    const validTransitions: Record<SalesOrderStatus, SalesOrderStatus[]> = {
      DRAFT: ["PENDING", "CONFIRMED", "CANCELLED"], // Allow direct transition to CONFIRMED
      PENDING: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["IN_PROGRESS", "CANCELLED"],
      IN_PROGRESS: ["SHIPPED", "CANCELLED"],
      SHIPPED: ["DELIVERED", "CANCELLED"],
      DELIVERED: [],
      CANCELLED: [],
    };
    
    return validTransitions[salesOrder.status] || [];
  };

  const availableTransitions = getAvailableStatusTransitions();
  const canConfirm = availableTransitions.includes("CONFIRMED");
  const canMarkPending = availableTransitions.includes("PENDING");
  const canMarkInProgress = availableTransitions.includes("IN_PROGRESS");
  const canMarkShipped = availableTransitions.includes("SHIPPED");
  const canMarkDelivered = availableTransitions.includes("DELIVERED");
  const canCancel = availableTransitions.includes("CANCELLED");

  const handleStatusChange = (newStatus: SalesOrderStatus) => {
    setPendingStatus(newStatus);
    setStatusDialogOpen(true);
  };

  const confirmStatusChange = async () => {
    if (!pendingStatus) return;
    
    try {
      await updateStatus(pendingStatus);
      setStatusDialogOpen(false);
      setPendingStatus(null);
    } catch (error) {
      console.error("Failed to update status:", error);
      setStatusDialogOpen(false);
      setPendingStatus(null);
      // Error is handled by the mutation
    }
  };

  const statusLabels: Record<SalesOrderStatus, string> = {
    DRAFT: "Draft",
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    IN_PROGRESS: "In Progress",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Sales Orders", href: "/sales/orders" },
    { label: salesOrder?.orderNumber || "Order Details" },
  ];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading sales order...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !salesOrder) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="text-error">
            {error ? `Error: ${error.message}` : "Sales order not found"}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title={`Order ${salesOrder.orderNumber}`}
        subtitle={`Created on ${new Date(salesOrder.createdAt).toLocaleDateString()}`}
        breadcrumbs={breadcrumbs}
        primaryActions={[
          {
            label: salesOrder.status === "DRAFT" 
              ? "Create Dispatch (Auto-confirms)" 
              : "Create Dispatch",
            icon: Package,
            onClick: () => router.push(`/dispatch/new?salesOrderId=${salesOrderId}`),
            variant: "primary",
            disabled: false, // Allow dispatch creation from DRAFT (will auto-confirm)
          },
          {
            label: "Create Invoice",
            icon: FileText,
            onClick: () => router.push(`/sales/invoices/new?salesOrderId=${salesOrderId}`),
            variant: "outline",
            disabled: !canCreateInvoice,
          },
          // Status transition buttons
          ...(canMarkPending ? [{
            label: "Mark as Pending",
            icon: ArrowRight,
            onClick: () => handleStatusChange("PENDING"),
            variant: "outline" as const,
            disabled: isUpdating,
          }] : []),
          ...(canConfirm ? [{
            label: "Confirm Order",
            icon: CheckCircle2,
            onClick: () => handleStatusChange("CONFIRMED"),
            variant: "primary" as const, // Make it primary to emphasize importance
            disabled: isUpdating,
          }] : []),
          ...(canMarkInProgress ? [{
            label: "Mark In Progress",
            icon: ArrowRight,
            onClick: () => handleStatusChange("IN_PROGRESS"),
            variant: "outline" as const,
            disabled: isUpdating,
          }] : []),
          ...(canMarkShipped ? [{
            label: "Mark Shipped",
            icon: Package,
            onClick: () => handleStatusChange("SHIPPED"),
            variant: "outline" as const,
            disabled: isUpdating,
          }] : []),
          ...(canMarkDelivered ? [{
            label: "Mark Delivered",
            icon: CheckCircle2,
            onClick: () => handleStatusChange("DELIVERED"),
            variant: "outline" as const,
            disabled: isUpdating,
          }] : []),
          ...(canCancel ? [{
            label: "Cancel Order",
            icon: XCircle,
            onClick: () => handleStatusChange("CANCELLED"),
            variant: "outline" as const,
            disabled: isUpdating,
          }] : []),
          {
            label: "Edit",
            icon: Edit,
            onClick: () => router.push(`/sales/orders/${salesOrderId}/edit`),
            variant: "outline",
            disabled: salesOrder?.status !== "DRAFT",
          },
          {
            label: "Delete",
            icon: Trash2,
            onClick: handleDelete,
            variant: "outline",
            disabled: isDeleting || salesOrder?.status !== "DRAFT",
          },
        ]}
      />

      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Status Guidance for DRAFT orders */}
          {salesOrder.status === "DRAFT" && (
            <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                <div className="flex-1">
                  <div className="font-medium text-foreground mb-1">Order is in Draft Status</div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>This order needs to be confirmed before it can be dispatched. You can:</p>
                    <ul className="list-disc list-inside ml-2 space-y-0.5">
                      <li>Click <strong>"Confirm Order"</strong> above to confirm now (reserves stock)</li>
                      <li>Create a dispatch directly - it will auto-confirm this order</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Order Information */}
          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-semibold">Order Information</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <div className="text-sm text-muted-foreground">Order Number</div>
                <div className="text-base font-medium">{salesOrder.orderNumber}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Status</div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium mt-1",
                    STATUS_COLORS[salesOrder.status]
                  )}
                >
                  {salesOrder.status.replace("_", " ")}
                </span>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Customer</div>
                <div className="text-base font-medium">
                  {salesOrder.customer?.displayName || salesOrder.customer?.companyName || "-"}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Order Date</div>
                <div className="text-base font-medium">
                  {new Date(salesOrder.orderDate).toLocaleDateString()}
                </div>
              </div>
              {salesOrder.expectedShipmentDate && (
                <div>
                  <div className="text-sm text-muted-foreground">Expected Shipment</div>
                  <div className="text-base font-medium">
                    {new Date(salesOrder.expectedShipmentDate).toLocaleDateString()}
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm text-muted-foreground">Total Amount</div>
                <div className="text-lg font-semibold">${salesOrder.totalAmount.toFixed(2)}</div>
              </div>
            </div>
            {salesOrder.notes && (
              <div>
                <div className="text-sm text-muted-foreground mb-1">Notes</div>
                <div className="text-sm text-foreground">{salesOrder.notes}</div>
              </div>
            )}
          </div>

          {/* Dispatch Progress */}
          {hasDispatches && (
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Dispatch Progress</h2>
                {allItemsDispatched && (
                  <span className="inline-flex items-center gap-2 text-sm text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    Fully Dispatched
                  </span>
                )}
              </div>
              <div className="space-y-4">
                {itemDispatchProgress.map((progress) => {
                  const item = salesOrder.items.find((i) => i.id === progress.itemId);
                  if (!item) return null;

                  return (
                    <div key={progress.itemId} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {item.product?.name || "Unknown Product"}
                        </span>
                        <span className="text-muted-foreground">
                          {progress.quantityDispatched} / {progress.quantityOrdered} dispatched
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className={cn(
                            "h-2 rounded-full transition-all",
                            progress.isFullyDispatched
                              ? "bg-success"
                              : progress.progress > 0
                              ? "bg-primary"
                              : "bg-muted"
                          )}
                          style={{ width: `${Math.min(progress.progress, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Dispatches */}
          {hasDispatches && (
            <div className="bg-card border border-border rounded-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Recent Dispatches</h2>
              <div className="space-y-2">
                {dispatches.slice(0, 5).map((dispatch) => (
                  <div
                    key={dispatch.id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => router.push(`/dispatch/${dispatch.id}`)}
                  >
                    <div>
                      <div className="font-medium">{dispatch.dispatchNumber}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(dispatch.dispatchDate || dispatch.createdAt), "MMM dd, yyyy")}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                        dispatch.status === "DELIVERED"
                          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                          : dispatch.status === "SHIPPED"
                          ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                      )}
                    >
                      {dispatch.status}
                    </span>
                  </div>
                ))}
              </div>
              {dispatches.length > 5 && (
                <Button
                  variant="outline"
                  className="w-full mt-4"
                  onClick={() => router.push(`/dispatch?salesOrderId=${salesOrderId}`)}
                >
                  View All Dispatches
                </Button>
              )}
            </div>
          )}

          {/* Recent Invoices */}
          {hasInvoices && (
            <div className="bg-card border border-border rounded-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Invoices</h2>
              <div className="space-y-2">
                {invoices.slice(0, 5).map((invoice) => (
                  <div
                    key={invoice.id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => router.push(`/sales/invoices/${invoice.id}`)}
                  >
                    <div>
                      <div className="font-medium">{invoice.invoiceNumber}</div>
                      <div className="text-sm text-muted-foreground">
                        ${invoice.totalAmount.toFixed(2)} • {format(new Date(invoice.invoiceDate), "MMM dd, yyyy")}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                        invoice.status === "PAID"
                          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                          : invoice.status === "PARTIALLY_PAID"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                          : invoice.status === "OVERDUE"
                          ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                      )}
                    >
                      {invoice.status.replace("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
              {invoices.length > 5 && (
                <Button
                  variant="outline"
                  className="w-full mt-4"
                  onClick={() => router.push(`/sales/invoices?salesOrderId=${salesOrderId}`)}
                >
                  View All Invoices
                </Button>
              )}
            </div>
          )}

          {/* Order Items */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-lg font-semibold mb-4">Order Items</h2>
            {salesOrder.items.length > 0 ? (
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
                      {hasDispatches && (
                        <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                          Dispatched
                        </th>
                      )}
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                        Unit Price
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesOrder.items.map((item) => {
                      const progress = itemDispatchProgress.find((p) => p.itemId === item.id);
                      return (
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
                          {hasDispatches && (
                            <td className="text-right py-3 px-4">
                              {progress ? (
                                <span
                                  className={cn(
                                    progress.isFullyDispatched
                                      ? "text-success font-medium"
                                      : "text-muted-foreground"
                                  )}
                                >
                                  {progress.quantityDispatched}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">0</span>
                              )}
                            </td>
                          )}
                          <td className="text-right py-3 px-4">${item.unitPrice.toFixed(2)}</td>
                          <td className="text-right py-3 px-4 font-medium">
                            ${item.totalPrice.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={hasDispatches ? 4 : 3} className="text-right py-3 px-4 font-semibold">
                        Total:
                      </td>
                      <td className="text-right py-3 px-4 text-lg font-semibold">
                        ${salesOrder.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No items in this order
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Sales Order"
        description={`Are you sure you want to delete order ${salesOrder?.orderNumber}? This action cannot be undone.`}
        variant="destructive"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isLoading={isDeleting}
      />

      {/* Status Change Confirmation Dialog */}
      <ConfirmDialog
        open={statusDialogOpen}
        onClose={() => {
          setStatusDialogOpen(false);
          setPendingStatus(null);
        }}
        onConfirm={confirmStatusChange}
        title="Change Order Status"
        description={
          pendingStatus
            ? `Are you sure you want to change this order status to "${statusLabels[pendingStatus]}"?`
            : ""
        }
        variant={pendingStatus === "CANCELLED" ? "destructive" : "default"}
        confirmLabel="Change Status"
        cancelLabel="Cancel"
        isLoading={isUpdating}
      />
    </DashboardLayout>
  );
}



