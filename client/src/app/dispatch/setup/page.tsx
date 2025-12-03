"use client";

import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import DispatchSetupWizard from "@/features/dispatch/components/DispatchSetupWizard";

export default function DispatchSetupPage() {
  const router = useRouter();

  const handleComplete = () => {
    // Setup complete - redirect to dashboard
    router.push("/");
  };

  return (
    <DashboardLayout>
      <DispatchSetupWizard />
    </DashboardLayout>
  );
}


