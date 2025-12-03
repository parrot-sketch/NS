/**
 * Create Customer Page
 * Mirrors Zoho's customer onboarding flow inside the Sales module
 */

"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import CustomerForm from "@/features/sales/components/CustomerForm";

function CreateCustomerPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Customers", href: "/sales/customers" },
    { label: "New Customer" },
  ];

  const handleSuccess = () => {
    // If coming from setup wizard, return to it
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/sales/customers");
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title={step === "customers" ? "Add Your First Customer" : "New Customer"}
        subtitle="Capture customer information, addresses, and contact persons in one organized flow."
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <CustomerForm onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreateCustomerPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <CreateCustomerPageContent />
    </Suspense>
  );
}



