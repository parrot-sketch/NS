/**
 * SearchParamsWrapper
 * Wraps components that use useSearchParams() in Suspense
 * This is required for Next.js static generation
 */

"use client";

import { Suspense, ReactNode } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";

interface SearchParamsWrapperProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function SearchParamsWrapper({ 
  children, 
  fallback = <DashboardLayout><div className="p-6">Loading...</div></DashboardLayout> 
}: SearchParamsWrapperProps) {
  return <Suspense fallback={fallback}>{children}</Suspense>;
}

