/**
 * Create Purchase Order Page
 */

"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import PurchaseOrderForm from "@/features/purchases/components/PurchaseOrderForm";

function CreatePurchaseOrderPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const productId = searchParams.get("productId");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Purchases", href: "/purchases" },
    { label: "Purchase Orders", href: "/purchases/orders" },
    { label: "New Order" },
  ];

  const handleSuccess = () => {
    // If coming from setup wizard, return to it
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/purchases/orders");
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Purchase Order"
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <PurchaseOrderForm onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreatePurchaseOrderPage() {
  return (
    <Suspense fallback={<DashboardLayout><div>Loading...</div></DashboardLayout>}>
      <CreatePurchaseOrderPageContent />
    </Suspense>
  );
}


