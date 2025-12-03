/**
 * Create Location Transfer Page
 * Page for creating a new location transfer
 */

"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import TransferForm from "@/features/inventory-transfers/components/TransferForm";

function CreateLocationTransferPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const sourceLocationId = searchParams.get("sourceLocationId");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Inventory", href: "/inventory" },
    { label: "Transfers", href: "/inventory/transfers" },
    { label: "New Transfer" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/inventory/transfers");
    }
  };

  const handleCancel = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/inventory/transfers");
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title="New Location Transfer"
        subtitle="Transfer stock between locations with full tracking and approval workflows."
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <TransferForm 
            onSuccess={handleSuccess}
            onCancel={handleCancel}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreateLocationTransferPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <CreateLocationTransferPageContent />
    </Suspense>
  );
}

