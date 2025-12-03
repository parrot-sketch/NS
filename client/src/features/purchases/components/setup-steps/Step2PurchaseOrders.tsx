/**
 * Step 2: Purchase Orders
 * Create purchase orders from vendors
 */

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { orderService } from "@/services/orderService";

interface Step2PurchaseOrdersProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step2PurchaseOrders({ onComplete, onSkip }: Step2PurchaseOrdersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Check if user is returning from order form
  const isReturning = searchParams.get("step") === "orders" || 
    (typeof window !== "undefined" && sessionStorage.getItem("purchase-setup-orders-visited") === "true");

  const { data: ordersResponse } = useQuery({
    queryKey: ["orders", "setup-check"],
    queryFn: () => orderService.getOrders({ limit: 10 }),
    staleTime: 5 * 60 * 1000,
  });

  const orders = ordersResponse?.items || [];
  const hasOrders = orders.length > 0;

  const handleCreatePurchaseOrder = () => {
    setHasRedirected(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("purchase-setup-orders-visited", "true");
    }
    router.push("/purchases/orders/new?returnTo=/purchases/setup&step=orders");
  };

  return (
    <div className="space-y-6">
      <div className="bg-info/5 border-l-2 border-info rounded p-3">
        <p className="text-sm text-foreground">
          Create purchase orders to track what you're buying from vendors.
        </p>
      </div>

      {hasOrders ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <span>You have {orders.length} purchase order{orders.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="space-y-2">
            {orders.slice(0, 3).map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-3 border border-border rounded-lg bg-card"
              >
                <div>
                  <div className="font-medium">{order.orderNumber}</div>
                  <div className="text-sm text-muted-foreground">
                    {order.supplier?.displayName || order.supplier?.companyName || "Unknown Supplier"}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium">${order.totalAmount.toFixed(2)}</div>
                  <div className="text-sm text-muted-foreground">{order.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="py-12 text-center space-y-6">
          <div>
            <h3 className="text-xl font-semibold mb-2">Create Purchase Orders</h3>
            <p className="text-muted-foreground">
              Create purchase orders to track items you're ordering from vendors.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-center gap-3">
        {!isReturning && !hasRedirected && (
          <Button variant="primary" onClick={handleCreatePurchaseOrder}>
            <Plus className="h-4 w-4 mr-2" />
            {hasOrders ? "Create Another Order" : "Create Purchase Order"}
          </Button>
        )}
        <Button variant="outline" onClick={onSkip}>
          {isReturning || hasOrders ? "Continue to Next Step" : "Skip for Now"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground text-center">
        {isReturning
          ? "You can always create more purchase orders later from the Purchase Orders page."
          : hasOrders
          ? "You can always create more purchase orders later from the Purchase Orders page."
          : "You can always create purchase orders later from the Purchase Orders page."}
      </p>
    </div>
  );
}

