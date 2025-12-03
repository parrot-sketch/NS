"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PaymentForm from "@/features/purchases/components/PaymentForm";

function NewPaymentPageContent() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");

  return (
    <DashboardLayout>
      <PaymentForm
        onSuccess={() => {
          if (returnTo) {
            window.location.href = returnTo;
          }
        }}
      />
    </DashboardLayout>
  );
}

export default function NewPaymentPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <NewPaymentPageContent />
    </Suspense>
  );
}



