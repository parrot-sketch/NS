/**
 * Location Transfers List Page
 * Page for displaying all location transfers
 */

"use client";

import dynamicImport from "next/dynamic";
import TransfersList from "@/features/inventory-transfers/components/TransfersList";

// Dynamically import DashboardLayout with SSR disabled to prevent icon serialization errors during build
const DashboardLayout = dynamicImport(
  () => import("@/components/layout").then((mod) => ({ default: mod.DashboardLayout })),
  { ssr: false }
);

// Force dynamic rendering to prevent prerendering errors with function component icons
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export default function LocationTransfersPage() {
  return (
    <DashboardLayout>
      <TransfersList />
    </DashboardLayout>
  );
}

