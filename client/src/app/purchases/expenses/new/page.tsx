"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ExpenseForm from "@/features/purchases/components/ExpenseForm";

function NewExpensePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");

  const handleSuccess = () => {
    if (returnTo) {
      router.push(returnTo);
    } else {
      router.push("/purchases/expenses");
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto px-6 py-8 max-w-4xl">
        <ExpenseForm onSuccess={handleSuccess} />
      </div>
    </DashboardLayout>
  );
}

export default function NewExpensePage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <div className="p-6">Loading expense form…</div>
        </DashboardLayout>
      }
    >
      <NewExpensePageContent />
    </Suspense>
  );
}



