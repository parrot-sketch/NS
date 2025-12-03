/**
 * Create Sales Order Page
 * Page for creating a new sales order
 */

"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import SalesOrderForm from "@/features/sales/components/SalesOrderForm";

function CreateSalesOrderPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const productId = searchParams.get("productId");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Sales Orders", href: "/sales/orders" },
    { label: "New Sales Order" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/sales/orders");
    }
  };

  return (
    <DashboardLayout>
      <ModuleHeader
        title={step === "orders" ? "Add Your First Sales Order" : "New Sales Order"}
        subtitle="Create a sales order to track items your customers are ordering from you."
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <SalesOrderForm onSuccess={handleSuccess} />
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreateSalesOrderPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <CreateSalesOrderPageContent />
    </Suspense>
  );
}

