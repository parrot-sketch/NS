/**
 * Authentication & Authorization Types
 * Type definitions for user authentication and role-based access control
 */

import type { User, UserRole } from "./index";

// Authentication Types
export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  department?: string;
}

// Backend auth payloads
export type BackendUserRole = "ADMIN" | "MANAGER" | "STAFF" | "VIEWER";

export interface AuthUserResponse {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  role: BackendUserRole | UserRole;
  department?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastLogin?: string | null;
}

export interface AuthUserPayload {
  user: AuthUserResponse;
}

export type AuthErrorReason =
  | "InvalidCredentials"
  | "AccountLocked"
  | "AccountDisabled"
  | "EmailNotVerified"
  | "TooManyRequests"
  | "AccessDenied"
  | "SessionExpired"
  | "RegistrationDisabled"
  | "ValidationError"
  | "NetworkError"
  | "Unknown";

export interface AuthErrorShape extends Error {
  reason: AuthErrorReason;
  status?: number;
  details?: unknown;
  isAuthError: true;
}

export interface AuthResponse {
  user: User & {
    firstName?: string;
    lastName?: string;
  };
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

export interface RefreshTokenResponse {
  accessToken: string;
  expiresIn: number;
}

// Permission Types
export type Permission =
  // Inventory permissions
  | "inventory.view"
  | "inventory.create"
  | "inventory.edit"
  | "inventory.delete"
  | "inventory.approve"
  | "inventory.export"
  // Product permissions
  | "products.view"
  | "products.create"
  | "products.edit"
  | "products.delete"
  | "products.manage"
  // Order permissions
  | "orders.view"
  | "orders.create"
  | "orders.edit"
  | "orders.approve"
  | "orders.cancel"
  | "orders.receive"
  // Supplier permissions
  | "suppliers.view"
  | "suppliers.create"
  | "suppliers.edit"
  | "suppliers.delete"
  | "suppliers.manage"
  // Analytics permissions
  | "analytics.view"
  | "analytics.export"
  | "analytics.advanced"
  // User management permissions
  | "users.view"
  | "users.create"
  | "users.edit"
  | "users.delete"
  | "users.manage"
  // System permissions
  | "settings.view"
  | "settings.edit"
  | "audit.view"
  | "audit.export";

export interface PermissionSet {
  [key: string]: boolean;
}

// Role Permission Mapping
export interface RolePermissions {
  role: UserRole;
  permissions: Permission[];
  level: number;
}

// Session Types
export interface Session {
  id: string;
  userId: string;
  deviceInfo?: string;
  ipAddress?: string;
  createdAt: string;
  lastActivity: string;
  expiresAt: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  permissions: PermissionSet;
}

// JWT Payload
export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  permissions: Permission[];
  department?: string;
  iat: number;
  exp: number;
}

// MFA Types
export interface MFASetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export interface MFAVerification {
  code: string;
  backupCode?: boolean;
}

// Password Reset Types
export interface PasswordResetRequest {
  email: string;
}

export interface PasswordReset {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

