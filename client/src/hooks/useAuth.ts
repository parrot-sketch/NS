/**
 * useAuth Hook
 * Convenience hook for accessing auth store
 */

import { useAuthStore } from "@/stores/authStore";
import type { Permission } from "@/types/auth";

export function useAuth() {
  const store = useAuthStore();

  return {
    // State
    user: store.user,
    isAuthenticated: store.isAuthenticated,
    isLoading: store.isLoading,
    permissions: store.permissions,

    // Actions
    login: store.login,
    register: store.register,
    logout: store.logout,
    refreshToken: store.refreshTokenAction,
    updateUser: store.updateUser,
    initialize: store.initialize,

    // Permission checks
    checkPermission: store.checkPermission,
    hasAnyPermission: store.hasAnyPermission,
    hasAllPermissions: store.hasAllPermissions,
  };
}

/**
 * usePermission Hook
 * Hook for checking specific permissions
 */
export function usePermission(permission: Permission): boolean {
  const { checkPermission } = useAuth();
  return checkPermission(permission);
}

/**
 * usePermissions Hook
 * Hook for checking multiple permissions
 */
export function usePermissions(permissions: Permission[]) {
  const { hasAnyPermission, hasAllPermissions, checkPermission } = useAuth();

  return {
    hasAny: () => hasAnyPermission(permissions),
    hasAll: () => hasAllPermissions(permissions),
    has: (permission: Permission) => checkPermission(permission),
  };
}

/**
 * useRequireAuth Hook
 * Hook that redirects to login if not authenticated
 */
export function useRequireAuth() {
  const { isAuthenticated, isLoading } = useAuth();

  if (!isLoading && !isAuthenticated) {
    if (typeof window !== "undefined") {
      window.location.href = "/auth/login";
    }
  }

  return { isAuthenticated, isLoading };
}

/**
 * useRequirePermission Hook
 * Hook that checks permission and shows error if missing
 */
export function useRequirePermission(permission: Permission) {
  const { checkPermission, isAuthenticated } = useAuth();

  if (isAuthenticated && !checkPermission(permission)) {
    // Could redirect to unauthorized page or show error
    return { hasPermission: false, isAuthenticated };
  }

  return { hasPermission: checkPermission(permission), isAuthenticated };
}

