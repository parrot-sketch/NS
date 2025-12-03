"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import DispatchForm from "@/features/dispatch/components/DispatchForm";
import { ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";

export default function EditDispatchPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatchId = params.id as string;
  const returnTo = searchParams.get("returnTo");

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Dispatch", href: "/dispatch" },
    { label: "Edit Dispatch", href: `/dispatch/${dispatchId}/edit` },
  ];

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push(`/dispatch/${dispatchId}`);
    }
  };

  const handleCancel = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push(`/dispatch/${dispatchId}`);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <ModuleHeader
          title="Edit Dispatch"
          description="Update dispatch information"
          breadcrumbs={breadcrumbs}
        />
        <DispatchForm dispatchId={dispatchId} onSuccess={handleSuccess} onCancel={handleCancel} />
      </div>
    </DashboardLayout>
  );
}

