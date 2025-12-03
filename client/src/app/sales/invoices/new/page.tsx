/**
 * Create Invoice Page
 * Page for creating a new invoice
 */

"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import InvoiceForm from "@/features/sales/components/InvoiceForm";

function CreateInvoicePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Invoices", href: "/sales/invoices" },
    { label: "New Invoice" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/sales/invoices");
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title={step === "invoices" ? "Add Your First Invoice" : "New Invoice"}
        subtitle="Record invoices from customers after delivering goods to track accounts receivable."
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <InvoiceForm onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreateInvoicePage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <CreateInvoicePageContent />
    </Suspense>
  );
}

