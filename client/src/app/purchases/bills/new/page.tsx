"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import BillForm from "@/features/purchases/components/BillForm";

function NewBillPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/purchases/bills");
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto px-6 py-8 max-w-5xl">
        {step === "bills" && (
          <div className="mb-6 bg-info/10 border-l-4 border-info rounded-lg p-4">
            <p className="text-sm text-foreground">
              <strong>Great!</strong> You're setting up your purchase module. Create your first bill to track accounts payable.
            </p>
          </div>
        )}
        <BillForm onSuccess={handleSuccess} />
      </div>
    </DashboardLayout>
  );
}

export default function NewBillPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <NewBillPageContent />
    </Suspense>
  );
}

