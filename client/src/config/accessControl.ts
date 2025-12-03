import type { Permission, UserRole } from "@/types";
import type { BackendUserRole } from "@/types/auth";

export type RoleKey = UserRole | Lowercase<BackendUserRole>;

export interface RouteAccessRule {
  path: string;
  permissions: Permission[];
  description?: string;
  fallback?: string;
}

const BASE_ROUTE_ACCESS: RouteAccessRule[] = [
  {
    path: "/",
    permissions: ["analytics.view"],
    description: "Dashboard overview",
  },
  {
    path: "/inventory",
    permissions: ["inventory.view"],
  },
  {
    path: "/inventory/adjustments",
    permissions: ["inventory.view"],
  },
  {
    path: "/items",
    permissions: ["products.view"],
  },
  {
    path: "/items/groups",
    permissions: ["products.view"],
  },
  {
    path: "/purchases/orders",
    permissions: ["orders.view"],
  },
  {
    path: "/purchases/receives",
    permissions: ["orders.view"],
  },
  {
    path: "/purchases/bills",
    permissions: ["orders.view"],
  },
  {
    path: "/sales/orders",
    permissions: ["orders.view"],
  },
  {
    path: "/sales/invoices",
    permissions: ["orders.view"],
  },
  {
    path: "/accounts",
    permissions: ["analytics.view"],
  },
  {
    path: "/users",
    permissions: ["users.view"],
  },
  {
    path: "/settings",
    permissions: ["settings.view"],
  },
];

export const ROUTE_ACCESS_MAP = new Map<string, RouteAccessRule>(
  BASE_ROUTE_ACCESS.map((rule) => [rule.path, rule])
);

export const ROLE_LANDING_ROUTES: Record<UserRole, string> = {
  admin: "/",
  manager: "/inventory",
  staff: "/inventory",
  viewer: "/",
};

export function getDefaultRouteForRole(role?: string): string {
  if (!role) return "/";
  const normalized = role.toLowerCase() as UserRole;
  return ROLE_LANDING_ROUTES[normalized] ?? "/";
}

export function getRouteAccess(pathname: string): RouteAccessRule | undefined {
  if (ROUTE_ACCESS_MAP.has(pathname)) {
    return ROUTE_ACCESS_MAP.get(pathname);
  }

  // Try to match dynamic segments by stripping trailing IDs
  const normalized = pathname.replace(/\/\d+$/, "");
  return ROUTE_ACCESS_MAP.get(normalized);
}




