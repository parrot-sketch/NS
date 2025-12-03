"use client";

import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import InventorySetupWizard from "@/features/inventory/components/InventorySetupWizard";

export default function InventorySetupPage() {
  const router = useRouter();

  const handleComplete = () => {
    // Setup complete - redirect to dashboard
    router.push("/");
  };

  return (
    <DashboardLayout>
      <InventorySetupWizard onComplete={handleComplete} />
    </DashboardLayout>
  );
}

