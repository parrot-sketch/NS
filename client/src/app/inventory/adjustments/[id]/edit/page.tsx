/**
 * Edit Inventory Adjustment Page
 * Page for editing an inventory adjustment
 */

"use client";

import { useParams, useSearchParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import InventoryAdjustmentForm from "@/features/inventory-adjustments/components/InventoryAdjustmentForm";

export default function EditInventoryAdjustmentPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const returnTo = searchParams.get("returnTo");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Inventory", href: "/inventory/adjustments" },
    { label: "Adjustments", href: "/inventory/adjustments" },
    { label: "Edit Adjustment" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push(`/inventory/adjustments/${id}`);
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Edit Inventory Adjustment"
        subtitle="Update adjustment notes and reason. Note: Quantities cannot be changed after creation."
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <InventoryAdjustmentForm adjustmentId={id} onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}

