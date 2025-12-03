/**
 * Protected Route Component
 * Wrapper component for protecting routes based on authentication and permissions
 */

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useRequireAuth } from "@/hooks";
import type { Permission } from "@/types/auth";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requirePermission?: Permission | Permission[];
  requireAllPermissions?: boolean;
  fallback?: React.ReactNode;
  redirectTo?: string;
}

export default function ProtectedRoute({
  children,
  requireAuth = true,
  requirePermission,
  requireAllPermissions = false,
  fallback,
  redirectTo = "/auth/login",
}: ProtectedRouteProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading, checkPermission, hasAnyPermission, hasAllPermissions } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    // Check authentication
    if (requireAuth && !isAuthenticated) {
      router.push(redirectTo);
      return;
    }

    // Check permissions
    if (requirePermission && isAuthenticated) {
      const permissions = Array.isArray(requirePermission)
        ? requirePermission
        : [requirePermission];

      const hasPermission = requireAllPermissions
        ? hasAllPermissions(permissions)
        : hasAnyPermission(permissions);

      if (!hasPermission) {
        router.push("/unauthorized");
        return;
      }
    }
  }, [
    isAuthenticated,
    isLoading,
    requireAuth,
    requirePermission,
    requireAllPermissions,
    router,
    redirectTo,
    checkPermission,
    hasAnyPermission,
    hasAllPermissions,
  ]);

  // Show loading state
  if (isLoading) {
    return (
      fallback || (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      )
    );
  }

  // Check authentication
  if (requireAuth && !isAuthenticated) {
    return null; // Will redirect in useEffect
  }

  // Check permissions
  if (requirePermission && isAuthenticated) {
    const permissions = Array.isArray(requirePermission)
      ? requirePermission
      : [requirePermission];

    const hasPermission = requireAllPermissions
      ? hasAllPermissions(permissions)
      : hasAnyPermission(permissions);

    if (!hasPermission) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-foreground mb-2">
              Access Denied
            </h1>
            <p className="text-muted-foreground">
              You don't have permission to access this page.
            </p>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
}


