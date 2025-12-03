"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AccountForm from "@/features/accounts/components/AccountForm";

function NewAccountPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");

  return (
    <DashboardLayout>
      <AccountForm
        onSuccess={() => {
          if (returnTo) {
            router.push(returnTo);
          } else {
            router.push("/accounts");
          }
        }}
      />
    </DashboardLayout>
  );
}

export default function NewAccountPage() {
  return (
    <Suspense fallback={<DashboardLayout><div>Loading...</div></DashboardLayout>}>
      <NewAccountPageContent />
    </Suspense>
  );
}
