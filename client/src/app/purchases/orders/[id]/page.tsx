/**
 * Purchase Order Details Page
 */

"use client";

import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useOrder } from "@/features/purchases/hooks/useOrder";
import { useParams, useRouter } from "next/navigation";
import { Eye, Edit, Trash2, ArrowLeft, Package, FileText, CheckCircle2, ArrowRight, Info, AlertCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { orderService, type OrderStatus } from "@/services/orderService";
import { receiveService } from "@/services/receiveService";
import { format } from "date-fns";

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  APPROVED: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  ORDERED: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  IN_TRANSIT: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  RECEIVED: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  CANCELLED: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function PurchaseOrderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const orderId = params.id as string;

  const { order, isLoading, error, deleteOrder, isDeleting } = useOrder({
    id: orderId,
  });

  // Fetch receives for this order to show progress
  const { data: receivesResponse } = useQuery({
    queryKey: ["purchase-receives", "order", orderId],
    queryFn: async () => {
      return await receiveService.getReceives({ orderId, limit: 100 });
    },
    enabled: !!orderId,
    staleTime: 2 * 60 * 1000,
  });

  const receives = receivesResponse?.items || [];

  // Calculate receive progress per item
  const itemProgress = order?.items.map((item) => {
    const receivedItems = receives.flatMap((receive) =>
      receive.items.filter((ri) => ri.orderItemId === item.id)
    );
    const totalReceived = receivedItems.reduce((sum, ri) => sum + ri.quantityReceived, 0);
    const progress = item.quantity > 0 ? (totalReceived / item.quantity) * 100 : 0;
    const isFullyReceived = totalReceived >= item.quantity;

    return {
      itemId: item.id,
      quantityOrdered: item.quantity,
      quantityReceived: totalReceived,
      progress,
      isFullyReceived,
    };
  }) || [];

  const allItemsReceived = itemProgress.length > 0 && itemProgress.every((ip) => ip.isFullyReceived);
  const hasReceives = receives.length > 0;

  // Status workflow configuration
  const statusWorkflow: Array<{ status: OrderStatus; label: string; description: string; nextAction?: string }> = [
    { status: "PENDING", label: "Pending", description: "Order created, awaiting approval", nextAction: "Approve Order" },
    { status: "APPROVED", label: "Approved", description: "Order approved, ready to send to vendor", nextAction: "Mark as Ordered" },
    { status: "ORDERED", label: "Ordered", description: "Order sent to vendor", nextAction: "Mark as In Transit" },
    { status: "IN_TRANSIT", label: "In Transit", description: "Goods are being shipped", nextAction: "Receive Stock" },
    { status: "RECEIVED", label: "Received", description: "All goods have been received", nextAction: "Create Bill" },
    { status: "CANCELLED", label: "Cancelled", description: "Order has been cancelled" },
  ];

  const currentStatusIndex = statusWorkflow.findIndex((s) => s.status === order?.status);
  const currentStatusInfo = statusWorkflow[currentStatusIndex] || statusWorkflow[0];

  // Get valid status transitions
  const getValidTransitions = (currentStatus: OrderStatus): OrderStatus[] => {
    const transitions: Record<OrderStatus, OrderStatus[]> = {
      PENDING: ["APPROVED", "CANCELLED"],
      APPROVED: ["ORDERED", "CANCELLED"],
      ORDERED: ["IN_TRANSIT", "CANCELLED"],
      IN_TRANSIT: ["RECEIVED", "CANCELLED"],
      RECEIVED: [],
      CANCELLED: [],
    };
    return transitions[currentStatus] || [];
  };

  // Store status before type narrowing to avoid TypeScript issues
  const orderStatus = order?.status;
  const validTransitions = order ? getValidTransitions(order.status) : [];
  const canUpdateStatus = validTransitions.length > 0 && orderStatus !== "RECEIVED" && orderStatus !== "CANCELLED";

  // Status update mutation
  const statusUpdateMutation = useMutation({
    mutationFn: (newStatus: OrderStatus) => orderService.updateOrderStatus(orderId, newStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  const handleStatusUpdate = async (newStatus: OrderStatus) => {
    if (confirm(`Are you sure you want to update the status to "${newStatus.replace("_", " ")}"?`)) {
      try {
        await statusUpdateMutation.mutateAsync(newStatus);
      } catch (error) {
        console.error("Failed to update status:", error);
        alert("Failed to update status. Please try again.");
      }
    }
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this purchase order?")) {
      try {
        await deleteOrder();
        router.push("/purchases/orders");
      } catch (error) {
        console.error("Failed to delete order:", error);
      }
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Purchases", href: "/purchases" },
    { label: "Purchase Orders", href: "/purchases/orders" },
    { label: order?.orderNumber || "Order Details" },
  ];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading order...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !order) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="text-error">
            {error ? `Error: ${error.message}` : "Order not found"}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title={`Order ${order.orderNumber}`}
        subtitle={`Created on ${new Date(order.createdAt).toLocaleDateString()}`}
        breadcrumbs={breadcrumbs}
        primaryActions={[
          {
            label: "Receive Stock",
            icon: Package,
            onClick: () => router.push(`/purchases/receives/new?orderId=${orderId}`),
            variant: "primary",
            disabled: orderStatus === "CANCELLED" || orderStatus === "RECEIVED",
          },
          {
            label: "Create Bill",
            icon: FileText,
            onClick: () => router.push(`/purchases/bills/new?orderId=${orderId}`),
            variant: "outline",
            disabled: !hasReceives,
          },
          {
            label: "Edit",
            icon: Edit,
            onClick: () => router.push(`/purchases/orders/${orderId}/edit`),
            variant: "outline",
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

      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Workflow Status Indicator */}
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Order Workflow</h2>
              {currentStatusInfo.nextAction && canUpdateStatus && (
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Next: {currentStatusInfo.nextAction}</span>
                </div>
              )}
            </div>
            <div className="relative">
              {/* Progress Line */}
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-muted">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${((currentStatusIndex + 1) / statusWorkflow.length) * 100}%` }}
                />
              </div>
              {/* Status Steps */}
              <div className="relative flex justify-between">
                {statusWorkflow.map((step, index) => {
                  const isActive = index <= currentStatusIndex;
                  const isCurrent = step.status === order.status;
                  const canTransition = validTransitions.includes(step.status);
                  
                  return (
                    <div key={step.status} className="flex flex-col items-center flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (canTransition && step.status !== order.status) {
                            handleStatusUpdate(step.status);
                          }
                        }}
                        disabled={!canTransition || step.status === order.status || statusUpdateMutation.isPending}
                        className={cn(
                          "relative z-10 w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all",
                          isCurrent
                            ? "bg-primary border-primary text-primary-foreground scale-110"
                            : isActive
                            ? "bg-primary/20 border-primary text-primary"
                            : "bg-background border-muted text-muted-foreground",
                          canTransition && step.status !== order.status && !statusUpdateMutation.isPending
                            ? "cursor-pointer hover:scale-110 hover:border-primary"
                            : "cursor-default"
                        )}
                        title={step.description}
                      >
                        {isActive && <CheckCircle2 className="h-5 w-5" />}
                      </button>
                      <div className="mt-2 text-center max-w-[100px]">
                        <div
                          className={cn(
                            "text-xs font-medium",
                            isCurrent ? "text-primary" : isActive ? "text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {step.label}
                        </div>
                        {isCurrent && (
                          <div className="text-xs text-muted-foreground mt-1">{step.description}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            
            {/* Quick Status Update Actions */}
            {canUpdateStatus && validTransitions.length > 0 && (
              <div className="mt-6 pt-6 border-t border-border">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-muted-foreground">Update Status:</span>
                  {validTransitions
                    .filter((status) => status !== "CANCELLED")
                    .map((status) => {
                      const statusInfo = statusWorkflow.find((s) => s.status === status);
                      return (
                        <Button
                          key={status}
                          variant="outline"
                          size="sm"
                          onClick={() => handleStatusUpdate(status)}
                          disabled={statusUpdateMutation.isPending}
                        >
                          {statusInfo?.label || status.replace("_", " ")}
                          <ArrowRight className="h-3 w-3 ml-1" />
                        </Button>
                      );
                    })}
                  {validTransitions.includes("CANCELLED") && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleStatusUpdate("CANCELLED")}
                      disabled={statusUpdateMutation.isPending}
                      className="text-destructive border-destructive hover:bg-destructive/10"
                    >
                      Cancel Order
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Order Information */}
          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-semibold">Order Information</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <div className="text-sm text-muted-foreground">Order Number</div>
                <div className="text-base font-medium">{order.orderNumber}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Status</div>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                      STATUS_COLORS[order.status]
                    )}
                  >
                    {order.status.replace("_", " ")}
                  </span>
                  {currentStatusInfo.description && (
                    <span className="text-xs text-muted-foreground">{currentStatusInfo.description}</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Supplier</div>
                <div className="text-base font-medium">
                  {order.supplier?.displayName || order.supplier?.companyName || "-"}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Order Date</div>
                <div className="text-base font-medium">
                  {new Date(order.orderDate).toLocaleDateString()}
                </div>
              </div>
              {order.expectedDeliveryDate && (
                <div>
                  <div className="text-sm text-muted-foreground">Expected Delivery</div>
                  <div className="text-base font-medium">
                    {new Date(order.expectedDeliveryDate).toLocaleDateString()}
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm text-muted-foreground">Total Amount</div>
                <div className="text-lg font-semibold">${order.totalAmount.toFixed(2)}</div>
              </div>
            </div>
            {order.notes && (
              <div>
                <div className="text-sm text-muted-foreground mb-1">Notes</div>
                <div className="text-sm text-foreground">{order.notes}</div>
              </div>
            )}
          </div>

          {/* Next Action Guidance */}
          {!hasReceives && order.status !== "CANCELLED" && order.status !== "RECEIVED" && (
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-primary mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-medium text-foreground mb-1">Next Step</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    {order.status === "IN_TRANSIT" || order.status === "ORDERED"
                      ? "Goods are ready to be received. Click 'Receive Stock' to record the receipt."
                      : "Update the order status as it progresses, then receive the goods when they arrive."}
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => router.push(`/purchases/receives/new?orderId=${orderId}`)}
                    disabled={orderStatus === "CANCELLED" || orderStatus === "RECEIVED"}
                  >
                    <Package className="h-4 w-4 mr-2" />
                    Receive Stock
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Receive Progress */}
          {hasReceives && (
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Receive Progress</h2>
                <div className="flex items-center gap-3">
                  {allItemsReceived && (
                    <span className="inline-flex items-center gap-2 text-sm text-success">
                      <CheckCircle2 className="h-4 w-4" />
                      Fully Received
                    </span>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/purchases/receives?orderId=${orderId}`)}
                  >
                    View All Receives
                  </Button>
                </div>
              </div>
              <div className="space-y-4">
                {itemProgress.map((progress) => {
                  const item = order.items.find((i) => i.id === progress.itemId);
                  if (!item) return null;

                  return (
                    <div key={progress.itemId} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {item.product?.name || "Unknown Product"}
                        </span>
                        <span className="text-muted-foreground">
                          {progress.quantityReceived} / {progress.quantityOrdered} received
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className={cn(
                            "h-2 rounded-full transition-all",
                            progress.isFullyReceived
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

          {/* Recent Receives */}
          {hasReceives && (
            <div className="bg-card border border-border rounded-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Recent Receives</h2>
              <div className="space-y-2">
                {receives.slice(0, 5).map((receive) => (
                  <div
                    key={receive.id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => router.push(`/purchases/receives/${receive.id}`)}
                  >
                    <div>
                      <div className="font-medium">{receive.receiveNumber}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(receive.receiveDate), "MMM dd, yyyy")}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                        receive.status === "COMPLETED"
                          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                          : receive.status === "PENDING"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                      )}
                    >
                      {receive.status}
                    </span>
                  </div>
                ))}
              </div>
              {receives.length > 5 && (
                <Button
                  variant="outline"
                  className="w-full mt-4"
                  onClick={() => router.push(`/purchases/receives?orderId=${orderId}`)}
                >
                  View All Receives
                </Button>
              )}
            </div>
          )}

          {/* Order Items */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-lg font-semibold mb-4">Order Items</h2>
            {order.items.length > 0 ? (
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
                      {hasReceives && (
                        <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                          Received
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
                    {order.items.map((item) => {
                      const progress = itemProgress.find((p) => p.itemId === item.id);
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
                          {hasReceives && (
                            <td className="text-right py-3 px-4">
                              {progress ? (
                                <span
                                  className={cn(
                                    progress.isFullyReceived
                                      ? "text-success font-medium"
                                      : "text-muted-foreground"
                                  )}
                                >
                                  {progress.quantityReceived}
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
                      <td colSpan={hasReceives ? 4 : 3} className="text-right py-3 px-4 font-semibold">
                        Total:
                      </td>
                      <td className="text-right py-3 px-4 text-lg font-semibold">
                        ${order.totalAmount.toFixed(2)}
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
    </DashboardLayout>
  );
}




