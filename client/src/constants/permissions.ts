/**
 * Permission Constants
 * Defines all permissions and role-permission mappings
 */

import type { Permission, RolePermissions } from "@/types/auth";

// All available permissions
export const PERMISSIONS: Record<string, Permission> = {
  // Inventory
  INVENTORY_VIEW: "inventory.view",
  INVENTORY_CREATE: "inventory.create",
  INVENTORY_EDIT: "inventory.edit",
  INVENTORY_DELETE: "inventory.delete",
  INVENTORY_APPROVE: "inventory.approve",
  INVENTORY_EXPORT: "inventory.export",
  // Products
  PRODUCTS_VIEW: "products.view",
  PRODUCTS_CREATE: "products.create",
  PRODUCTS_EDIT: "products.edit",
  PRODUCTS_DELETE: "products.delete",
  PRODUCTS_MANAGE: "products.manage",
  // Orders
  ORDERS_VIEW: "orders.view",
  ORDERS_CREATE: "orders.create",
  ORDERS_EDIT: "orders.edit",
  ORDERS_APPROVE: "orders.approve",
  ORDERS_CANCEL: "orders.cancel",
  ORDERS_RECEIVE: "orders.receive",
  // Suppliers
  SUPPLIERS_VIEW: "suppliers.view",
  SUPPLIERS_CREATE: "suppliers.create",
  SUPPLIERS_EDIT: "suppliers.edit",
  SUPPLIERS_DELETE: "suppliers.delete",
  SUPPLIERS_MANAGE: "suppliers.manage",
  // Analytics
  ANALYTICS_VIEW: "analytics.view",
  ANALYTICS_EXPORT: "analytics.export",
  ANALYTICS_ADVANCED: "analytics.advanced",
  // Users
  USERS_VIEW: "users.view",
  USERS_CREATE: "users.create",
  USERS_EDIT: "users.edit",
  USERS_DELETE: "users.delete",
  USERS_MANAGE: "users.manage",
  // System
  SETTINGS_VIEW: "settings.view",
  SETTINGS_EDIT: "settings.edit",
  AUDIT_VIEW: "audit.view",
  AUDIT_EXPORT: "audit.export",
} as const;

// Role-Permission Mappings
// Note: Roles are stored in lowercase here, but backend returns uppercase (ADMIN, MANAGER, etc.)
// The getPermissionsForRole function handles case-insensitive matching
export const ROLE_PERMISSIONS: RolePermissions[] = [
  {
    role: "admin", // Matches both "admin" and "ADMIN"
    level: 4,
    permissions: [
      // All permissions
      ...Object.values(PERMISSIONS),
    ],
  },
  {
    role: "manager",
    level: 3,
    permissions: [
      // Inventory
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.INVENTORY_CREATE,
      PERMISSIONS.INVENTORY_EDIT,
      PERMISSIONS.INVENTORY_APPROVE,
      PERMISSIONS.INVENTORY_EXPORT,
      // Products
      PERMISSIONS.PRODUCTS_VIEW,
      PERMISSIONS.PRODUCTS_CREATE,
      PERMISSIONS.PRODUCTS_EDIT,
      PERMISSIONS.PRODUCTS_DELETE,
      PERMISSIONS.PRODUCTS_MANAGE,
      // Orders
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_CREATE,
      PERMISSIONS.ORDERS_EDIT,
      PERMISSIONS.ORDERS_APPROVE,
      PERMISSIONS.ORDERS_CANCEL,
      PERMISSIONS.ORDERS_RECEIVE,
      // Suppliers
      PERMISSIONS.SUPPLIERS_VIEW,
      PERMISSIONS.SUPPLIERS_CREATE,
      PERMISSIONS.SUPPLIERS_EDIT,
      PERMISSIONS.SUPPLIERS_DELETE,
      PERMISSIONS.SUPPLIERS_MANAGE,
      // Analytics
      PERMISSIONS.ANALYTICS_VIEW,
      PERMISSIONS.ANALYTICS_EXPORT,
      PERMISSIONS.ANALYTICS_ADVANCED,
      // Users (view only)
      PERMISSIONS.USERS_VIEW,
      // Settings
      PERMISSIONS.SETTINGS_VIEW,
      // Audit
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_EXPORT,
    ],
  },
  {
    role: "staff",
    level: 2,
    permissions: [
      // Inventory
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.INVENTORY_CREATE,
      PERMISSIONS.INVENTORY_EDIT,
      // Products
      PERMISSIONS.PRODUCTS_VIEW,
      PERMISSIONS.PRODUCTS_CREATE,
      PERMISSIONS.PRODUCTS_EDIT,
      // Orders
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_CREATE,
      PERMISSIONS.ORDERS_EDIT,
      // Suppliers
      PERMISSIONS.SUPPLIERS_VIEW,
      // Analytics (basic)
      PERMISSIONS.ANALYTICS_VIEW,
    ],
  },
  {
    role: "viewer",
    level: 1,
    permissions: [
      // Read-only access
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.PRODUCTS_VIEW,
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.SUPPLIERS_VIEW,
      PERMISSIONS.ANALYTICS_VIEW,
    ],
  },
];

/**
 * Get permissions for a role
 * Handles case-insensitive role matching (ADMIN vs admin)
 */
export function getPermissionsForRole(role: string): Permission[] {
  // Normalize role to lowercase for comparison
  const normalizedRole = role.toLowerCase();
  const rolePerms = ROLE_PERMISSIONS.find((rp) => rp.role.toLowerCase() === normalizedRole);
  return rolePerms?.permissions || [];
}

/**
 * Check if a role has a specific permission
 */
export function roleHasPermission(
  role: string,
  permission: Permission
): boolean {
  const permissions = getPermissionsForRole(role);
  return permissions.includes(permission);
}


