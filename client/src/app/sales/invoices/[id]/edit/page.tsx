/**
 * Edit Invoice Page
 */

"use client";

import { useSearchParams } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import InvoiceForm from "@/features/sales/components/InvoiceForm";
import { useParams } from "next/navigation";

export default function EditInvoicePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const invoiceId = params.id as string;
  const returnTo = searchParams.get("returnTo");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Invoices", href: "/sales/invoices" },
    { label: "Edit Invoice" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      window.location.href = returnTo;
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Edit Invoice"
        subtitle="Update invoice details and items"
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <InvoiceForm invoiceId={invoiceId} onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}



