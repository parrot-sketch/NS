"use client";

import type { ReactNode } from "react";
import PermissionGuard from "./PermissionGuard";
import ClientDashboardLayout from "@/components/layout/ClientDashboardLayout";
import type { Permission } from "@/types/auth";

interface GuardedPageProps {
  requiredPermissions?: Permission[];
  children: ReactNode;
  fallback?: ReactNode;
  loadingFallback?: ReactNode;
}

export default function GuardedPage({
  requiredPermissions,
  children,
  fallback,
  loadingFallback,
}: GuardedPageProps) {
  return (
    <PermissionGuard
      requiredPermissions={requiredPermissions}
      fallback={fallback}
      loadingFallback={loadingFallback}
    >
      <ClientDashboardLayout>{children}</ClientDashboardLayout>
    </PermissionGuard>
  );
}




