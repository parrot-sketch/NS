/**
 * Edit Purchase Order Page
 */

"use client";

import { useSearchParams } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import PurchaseOrderForm from "@/features/purchases/components/PurchaseOrderForm";
import { useParams } from "next/navigation";

export default function EditPurchaseOrderPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = params.id as string;
  const returnTo = searchParams.get("returnTo");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Purchases", href: "/purchases" },
    { label: "Purchase Orders", href: "/purchases/orders" },
    { label: "Edit Order" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      window.location.href = returnTo;
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Edit Purchase Order"
        subtitle="Update purchase order details and items"
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <PurchaseOrderForm orderId={orderId} onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}




