/**
 * Location Transfer Detail Page
 * Page for viewing and managing a location transfer
 */

"use client";

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import TransferDetail from "@/features/inventory-transfers/components/TransferDetail";
import { useTransfer } from "@/features/inventory-transfers/hooks/useTransfers";

function LocationTransferDetailPageContent() {
  const params = useParams();
  const router = useRouter();
  const transferId = params.id as string;

  const { data: transfer, isLoading } = useTransfer(transferId);

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Inventory", href: "/inventory" },
    { label: "Transfers", href: "/inventory/transfers" },
    { label: transfer?.transferNumber || "Transfer" },
  ];

  return (
    <DashboardLayout>
      <ModuleHeader
        title={transfer?.transferNumber || "Transfer Details"}
        subtitle="View and manage transfer workflow"
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {isLoading ? (
            <div className="space-y-4">
              <div className="h-12 bg-muted animate-pulse rounded-lg" />
              <div className="h-64 bg-muted animate-pulse rounded-lg" />
            </div>
          ) : (
            <TransferDetail transferId={transferId} />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function LocationTransferDetailPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>}>
      <LocationTransferDetailPageContent />
    </Suspense>
  );
}

