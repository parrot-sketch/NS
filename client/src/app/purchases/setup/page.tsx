/**
 * Purchase Setup Page
 * Page for the purchase module setup wizard
 */

"use client";

import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import PurchaseSetupWizard from "@/features/purchases/components/PurchaseSetupWizard";

export default function PurchaseSetupPage() {
  const router = useRouter();

  const handleComplete = () => {
    // Setup complete - redirect to dashboard
    router.push("/");
  };

  return (
    <DashboardLayout>
      <PurchaseSetupWizard onComplete={handleComplete} />
    </DashboardLayout>
  );
}




