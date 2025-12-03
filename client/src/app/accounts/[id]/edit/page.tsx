"use client";

import { use } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AccountForm from "@/features/accounts/components/AccountForm";

export default function EditAccountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <DashboardLayout>
      <AccountForm accountId={id} />
    </DashboardLayout>
  );
}

