"use client";

import { DashboardLayout } from "@/components/layout";
import AccountSetupWizard from "@/features/accounts/components/AccountSetupWizard";

export default function AccountSetupPage() {
  return (
    <DashboardLayout>
      <AccountSetupWizard />
    </DashboardLayout>
  );
}



