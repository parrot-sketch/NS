/**
 * Step 2: Sales Orders
 * Primary action: Create a sales order
 */

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { salesOrderService } from "@/services/salesOrderService";
import { format } from "date-fns";

interface Step2SalesOrdersProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step2SalesOrders({ onComplete, onSkip }: Step2SalesOrdersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Check if user is returning from sales order form
  const isReturning = searchParams.get("step") === "orders" || 
    (typeof window !== "undefined" && sessionStorage.getItem("sales-setup-orders-visited") === "true");

  const { data: salesOrdersResponse } = useQuery({
    queryKey: ["sales-orders", "setup-check"],
    queryFn: () => salesOrderService.getSalesOrders({ limit: 10 }),
    staleTime: 5 * 60 * 1000,
  });

  const salesOrders = salesOrdersResponse?.items || [];
  const hasSalesOrders = salesOrders.length > 0;

  const handleCreateSalesOrder = () => {
    setHasRedirected(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("sales-setup-orders-visited", "true");
    }
    router.push("/sales/orders/new?returnTo=/sales/setup&step=orders");
  };

  return (
    <div className="space-y-6">
      <div className="bg-info/5 border-l-2 border-info rounded p-3 mb-6">
        <p className="text-sm text-foreground">
          <strong>Sales Orders:</strong> Create sales orders to track items your customers are ordering from you.
        </p>
      </div>

      {hasSalesOrders ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span>You have {salesOrders.length} sales order{salesOrders.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="space-y-2">
            {salesOrders.slice(0, 5).map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-3 border border-border rounded-lg bg-card"
              >
                <div>
                  <div className="font-medium">{order.orderNumber}</div>
                  <div className="text-sm text-muted-foreground">
                    {order.customer?.displayName || "Unknown Customer"} • {format(new Date(order.orderDate), "MMM dd, yyyy")}
                  </div>
                </div>
                <div className="text-sm font-medium">
                  ${Number(order.totalAmount).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="py-12 text-center space-y-6">
          <div>
            <h3 className="text-xl font-semibold mb-2">Create Sales Orders</h3>
            <p className="text-muted-foreground">
              Create sales orders to track items your customers are ordering from you.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-center gap-3">
        {!isReturning && !hasRedirected && (
          <Button variant="primary" onClick={handleCreateSalesOrder}>
            <Plus className="h-4 w-4 mr-2" />
            {hasSalesOrders ? "Create Another Order" : "Create Sales Order"}
          </Button>
        )}
        <Button variant="outline" onClick={onSkip}>
          {isReturning || hasSalesOrders ? "Continue to Next Step" : "Skip for Now"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground text-center">
        {isReturning
          ? "You can always create more sales orders later from the Sales Orders page."
          : hasSalesOrders
          ? "You can always create more sales orders later from the Sales Orders page."
          : "You can always create sales orders later from the Sales Orders page."}
      </p>
    </div>
  );
}



