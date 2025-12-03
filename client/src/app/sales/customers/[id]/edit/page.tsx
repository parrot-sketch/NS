/**
 * Edit Customer Page
 * Page for editing a customer
 */

"use client";

import { useParams } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import CustomerForm from "@/features/sales/components/CustomerForm";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useCustomer } from "@/features/sales/hooks/useCustomer";

export default function EditCustomerPage() {
  const params = useParams();
  const customerId = params.id as string;

  const { customer, isLoading } = useCustomer({ id: customerId });

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Customers", href: "/sales/customers" },
    { label: customer?.displayName || "Customer", href: `/sales/customers/${customerId}` },
    { label: "Edit" },
  ];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading customer...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Edit Customer"
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <CustomerForm customerId={customerId} />
        </div>
      </div>
    </DashboardLayout>
  );
}



