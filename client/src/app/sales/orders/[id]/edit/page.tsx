/**
 * Edit Sales Order Page
 */

"use client";

import { useSearchParams } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import SalesOrderForm from "@/features/sales/components/SalesOrderForm";
import { useParams } from "next/navigation";

export default function EditSalesOrderPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const salesOrderId = params.id as string;
  const returnTo = searchParams.get("returnTo");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Sales Orders", href: "/sales/orders" },
    { label: "Edit Sales Order" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      window.location.href = returnTo;
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Edit Sales Order"
        subtitle="Update sales order details and items"
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <SalesOrderForm salesOrderId={salesOrderId} onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}



