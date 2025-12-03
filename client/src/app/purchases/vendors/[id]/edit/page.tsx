/**
 * Edit Vendor Page
 * Page for editing a vendor
 */

"use client";

import { useParams } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import VendorForm from "@/features/purchases/components/VendorForm";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useSupplier } from "@/features/purchases/hooks/useSupplier";

export default function EditVendorPage() {
  const params = useParams();
  const vendorId = params.id as string;

  const { supplier, isLoading } = useSupplier({ id: vendorId });

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Purchases", href: "/purchases" },
    { label: "Vendors", href: "/purchases/vendors" },
    { label: supplier?.displayName || "Vendor", href: `/purchases/vendors/${vendorId}` },
    { label: "Edit" },
  ];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading vendor...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Edit Vendor"
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <VendorForm vendorId={vendorId} />
        </div>
      </div>
    </DashboardLayout>
  );
}




