import { getPermissionsForRole } from "@/constants/permissions";
import type { PermissionSet, AuthUserResponse, BackendUserRole } from "@/types/auth";
import type { User, UserRole } from "@/types";

const ROLE_MAP: Record<BackendUserRole, UserRole> = {
  ADMIN: "admin",
  MANAGER: "manager",
  STAFF: "staff",
  VIEWER: "viewer",
};

export function normalizeUserRole(role: BackendUserRole | UserRole): UserRole {
  if (role.toUpperCase() in ROLE_MAP) {
    return ROLE_MAP[role.toUpperCase() as BackendUserRole];
  }
  return role.toLowerCase() as UserRole;
}

export function mapAuthUser(apiUser: AuthUserResponse): User {
  const role = normalizeUserRole(apiUser.role);
  const nameFromApi = [apiUser.firstName, apiUser.lastName].filter(Boolean).join(" ").trim();

  return {
    id: apiUser.id,
    email: apiUser.email,
    name: nameFromApi || apiUser.email,
    role,
    department: apiUser.department ?? undefined,
    isActive: apiUser.isActive,
    createdAt: apiUser.createdAt,
    updatedAt: apiUser.updatedAt,
    lastLogin: apiUser.lastLogin,
  };
}

export function buildPermissionSetFromRole(role: BackendUserRole | UserRole): PermissionSet {
  const normalizedRole = normalizeUserRole(role);
  const permissions = getPermissionsForRole(normalizedRole);
  return permissions.reduce<PermissionSet>((acc, permission) => {
    acc[permission] = true;
    return acc;
  }, {});
}




