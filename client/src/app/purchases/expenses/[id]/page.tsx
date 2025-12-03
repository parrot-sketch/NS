"use client";

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ExpenseForm from "@/features/purchases/components/ExpenseForm";

function ExpenseDetailPageContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const expenseId = params.id;

  return (
    <DashboardLayout>
      <div className="container mx-auto px-6 py-8 max-w-4xl space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-foreground">Expense Details</h1>
          <button
            type="button"
            onClick={() => router.push("/purchases/expenses")}
            className="text-sm text-primary hover:underline"
          >
            Back to Expenses
          </button>
        </div>
        <ExpenseForm expenseId={expenseId} />
      </div>
    </DashboardLayout>
  );
}

export default function ExpenseDetailPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <div className="p-6">Loading expense…</div>
        </DashboardLayout>
      }
    >
      <ExpenseDetailPageContent />
    </Suspense>
  );
}



