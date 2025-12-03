/**
 * Step 1: Add Vendors
 * Primary action: Create a vendor
 * Secondary actions: Create Purchase Order, Create Bill
 */

"use client";

import { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { supplierService } from "@/services/supplierService";

interface Step1VendorsProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step1Vendors({ onComplete, onSkip }: Step1VendorsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Check if user is returning from vendor form
  const isReturning = searchParams.get("step") === "vendors" || 
    (typeof window !== "undefined" && sessionStorage.getItem("purchase-setup-vendors-visited") === "true");

  // Check if vendors exist
  const { data: suppliersResponse } = useQuery({
    queryKey: ["suppliers", "setup-check"],
    queryFn: () => supplierService.getSuppliers({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const vendors = useMemo(() => {
    if (!suppliersResponse) return [];
    return suppliersResponse.items || [];
  }, [suppliersResponse]);
  const hasVendors = vendors.length > 0;

  const handleCreateVendor = () => {
    setHasRedirected(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("purchase-setup-vendors-visited", "true");
    }
    router.push("/purchases/vendors/new?returnTo=/purchases/setup&step=vendors");
  };

  const handleCreatePurchaseOrder = () => {
    router.push("/purchases/orders/new?returnTo=/purchases/setup&step=orders");
  };

  const handleCreateBill = () => {
    router.push("/purchases/bills/new?returnTo=/purchases/setup&step=bills");
  };

  return (
    <div className="space-y-6">
      <div className="bg-info/5 border-l-2 border-info rounded p-3 mb-6">
        <p className="text-sm text-foreground">
          <strong>Get started:</strong> Add your vendors to begin recording purchase details. You can also create a purchase order and bill for any items you buy from your vendors.
        </p>
      </div>

      {hasVendors && (
        <div className="bg-success/5 border-l-4 border-success rounded-lg p-4 mb-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-success" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Great! You have {vendors.length} vendor{vendors.length !== 1 ? "s" : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                {isReturning 
                  ? "Ready to continue to the next step?"
                  : "You can add more vendors or continue to purchase orders."}
              </p>
            </div>
          </div>
        </div>
      )}

      {hasVendors && (
        <div className="space-y-2 mb-6">
          {vendors.slice(0, 3).map((vendor) => (
            <div
              key={vendor.id}
              className="flex items-center justify-between p-3 border border-border rounded-lg bg-card"
            >
              <div>
                <div className="font-medium">{vendor.displayName}</div>
                <div className="text-sm text-muted-foreground">
                  {vendor.email || vendor.workPhone || "No contact info"}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="py-12 text-center space-y-6">
        <div>
          <h3 className="text-xl font-semibold mb-2">Add Your Vendors</h3>
          <p className="text-muted-foreground">
            {isReturning
              ? "You can add more vendors anytime from the Vendors page. Ready to continue?"
              : hasVendors
              ? "Create vendor contacts to track your suppliers and manage purchase transactions."
              : "Create vendor contacts to track your suppliers and manage purchase transactions."}
          </p>
        </div>
        
        <div className="flex items-center justify-center gap-3">
          {!isReturning && !hasRedirected && (
            <Button variant="primary" onClick={handleCreateVendor}>
              <Plus className="h-4 w-4 mr-2" />
              {hasVendors ? "Add Another Vendor" : "Create a vendor"}
            </Button>
          )}
          <Button variant="outline" onClick={onSkip}>
            {isReturning || hasVendors ? "Continue to Next Step" : "Skip for Now"}
          </Button>
        </div>

        {!isReturning && (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground pt-4 border-t border-border">
            <button
              onClick={() => router.push("/purchases/orders/new?returnTo=/purchases/setup&step=orders")}
              className="text-primary hover:underline"
            >
              Create a Purchase Order
            </button>
            <span className="text-muted-foreground">|</span>
            <button
              onClick={() => router.push("/purchases/bills/new?returnTo=/purchases/setup&step=bills")}
              className="text-primary hover:underline"
            >
              Create a bill
            </button>
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          You can always add more vendors later from the Vendors page.
        </p>
      </div>
    </div>
  );
}


