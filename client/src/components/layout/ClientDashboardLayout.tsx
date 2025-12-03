/**
 * Client Dashboard Layout
 * Client-only wrapper for DashboardLayout to prevent SSR icon serialization errors
 * Use this instead of DashboardLayout in page components
 */

"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

interface ClientDashboardLayoutProps {
  children: ReactNode;
}

// Dynamically import DashboardLayout with SSR disabled to prevent icon serialization errors during build
const DashboardLayout = dynamic(
  () => import("./DashboardLayout").then((mod) => ({ default: mod.default })),
  { ssr: false }
);

export default function ClientDashboardLayout({ children }: ClientDashboardLayoutProps) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
