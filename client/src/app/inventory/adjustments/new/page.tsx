/**
 * Create Inventory Adjustment Page
 * Page for creating a new inventory adjustment
 */

"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import InventoryAdjustmentForm from "@/features/inventory-adjustments/components/InventoryAdjustmentForm";

function CreateInventoryAdjustmentPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const productId = searchParams.get("productId");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Inventory", href: "/inventory" },
    { label: "Adjustments", href: "/inventory/adjustments" },
    { label: "New Adjustment" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/inventory/adjustments");
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title={step === "adjustments" ? "Add Your First Adjustment" : "New Inventory Adjustment"}
        subtitle="Adjust inventory quantities to correct discrepancies and maintain accurate stock levels."
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <InventoryAdjustmentForm 
            onSuccess={handleSuccess}
            // productId is already handled by the form component via searchParams
          />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreateInventoryAdjustmentPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <CreateInventoryAdjustmentPageContent />
    </Suspense>
  );
}

