/**
 * Create Vendor Page
 * Mirrors Zoho's vendor onboarding flow inside the Purchases module
 */

"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import VendorForm from "@/features/purchases/components/VendorForm";

function CreateVendorPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Purchases", href: "/purchases" },
    { label: "Vendors", href: "/purchases/vendors" },
    { label: "New Vendor" },
  ];

  const handleSuccess = () => {
    // If coming from setup wizard, return to it
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/purchases/vendors");
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title={step === "vendors" ? "Add Your First Vendor" : "New Vendor"}
        subtitle="Capture vendor information, addresses, and contact persons in one organized flow."
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <VendorForm onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreateVendorPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <CreateVendorPageContent />
    </Suspense>
  );
}



