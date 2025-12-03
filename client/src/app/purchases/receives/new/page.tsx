"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ReceiveForm from "@/features/purchases/components/ReceiveForm";

function NewReceivePageContent() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const productId = searchParams.get("productId");
  const orderId = searchParams.get("orderId");

  return (
    <DashboardLayout>
      <ReceiveForm
        initialProductId={productId || undefined}
        initialOrderId={orderId || undefined}
        // Don't override onSuccess - let the hook handle redirects
        // It will redirect to receive detail page or returnTo if provided
      />
    </DashboardLayout>
  );
}

export default function NewReceivePage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <NewReceivePageContent />
    </Suspense>
  );
}



