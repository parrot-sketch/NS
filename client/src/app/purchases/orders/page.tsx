
"use client";

import dynamicImport from "next/dynamic";
import OrdersList from "@/features/purchases/components/OrdersList";

// Dynamically import DashboardLayout with SSR disabled to prevent icon serialization errors during build
const DashboardLayout = dynamicImport(
  () => import("@/components/layout").then((mod) => ({ default: mod.DashboardLayout })),
  { ssr: false }
);

// Force dynamic rendering to prevent prerendering errors with function component icons
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export default function PurchaseOrdersPage() {
  return (
    <DashboardLayout>
      <OrdersList />
    </DashboardLayout>
  );
}




