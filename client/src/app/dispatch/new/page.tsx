"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import DispatchForm from "@/features/dispatch/components/DispatchForm";
import { ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";

function NewDispatchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const salesOrderId = searchParams.get("salesOrderId");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Dispatch", href: "/dispatch" },
    { label: "New Dispatch", href: "/dispatch/new" },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/dispatch");
    }
  };

  const handleCancel = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/dispatch");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <ModuleHeader
          title="Create Dispatch"
          description="Create a new dispatch for a sales order"
          breadcrumbs={breadcrumbs}
        />
        <DispatchForm onSuccess={handleSuccess} onCancel={handleCancel} />
      </div>
    </DashboardLayout>
  );
}

export default function NewDispatchPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <NewDispatchPageContent />
    </Suspense>
  );
}


