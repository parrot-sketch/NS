"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks";
import { getRouteAccess } from "@/config/accessControl";
import AccessDenied from "./AccessDenied";

import type { Permission } from "@/types/auth";

interface PermissionGuardProps {
  requiredPermissions?: Permission[];
  fallback?: React.ReactNode;
  loadingFallback?: React.ReactNode;
  redirectPath?: string;
  unauthenticatedRedirect?: string;
  children: React.ReactNode;
}

const defaultLoading = (
  <div className="flex min-h-screen items-center justify-center">
    <div className="text-muted-foreground">Loading...</div>
  </div>
);

export default function PermissionGuard({
  requiredPermissions,
  fallback,
  loadingFallback,
  redirectPath,
  unauthenticatedRedirect,
  children,
}: PermissionGuardProps) {
  const { isAuthenticated, isLoading, hasAnyPermission } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const routeRule = useMemo(() => getRouteAccess(pathname), [pathname]);
  const permissions = useMemo<Permission[]>(
    () => (requiredPermissions ?? routeRule?.permissions ?? []) as Permission[],
    [requiredPermissions, routeRule]
  );
  const redirectTarget = redirectPath ?? routeRule?.fallback;
  const [status, setStatus] = useState<"checking" | "authorized" | "unauthorized">("checking");

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!isAuthenticated) {
      const destination =
        unauthenticatedRedirect ?? `/auth/login?redirect=${encodeURIComponent(pathname)}`;
      router.replace(destination);
      setStatus("checking");
      return;
    }

    const hasAccess = permissions.length === 0 || hasAnyPermission(permissions);

    if (!hasAccess) {
      if (redirectTarget) {
        router.replace(redirectTarget);
      }
      setStatus("unauthorized");
      return;
    }

    setStatus("authorized");
  }, [
    isAuthenticated,
    isLoading,
    hasAnyPermission,
    permissions,
    pathname,
    router,
    redirectTarget,
    unauthenticatedRedirect,
  ]);

  if (isLoading || status === "checking") {
    return <>{loadingFallback ?? defaultLoading}</>;
  }

  if (status === "unauthorized") {
    return <>{fallback ?? <AccessDenied />}</>;
  }

  return <>{children}</>;
}

