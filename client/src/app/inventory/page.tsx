"use client";

import { Suspense } from "react";
import GuardedPage from "@/components/auth/GuardedPage";
import InventoryOverview from "@/features/inventory/components/InventoryOverview";

export default function InventoryPage() {
  return (
    <GuardedPage requiredPermissions={["inventory.view"]}>
      <Suspense fallback={<div className="py-8 text-center text-sm text-muted-foreground">Loading inventory...</div>}>
        <InventoryOverview />
      </Suspense>
    </GuardedPage>
  );
}



