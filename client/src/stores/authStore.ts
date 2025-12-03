/**
 * Auth Store
 * Zustand store for authentication state management
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AuthState,
  LoginCredentials,
  RegisterData,
  Permission,
  PermissionSet,
} from "@/types/auth";
import type { User } from "@/types";
import { mapAuthUser, buildPermissionSetFromRole } from "@/features/auth/utils/userMapping";
import { AuthError } from "@/features/auth/utils/authErrors";
import { authService } from "@/services/authService";

interface AuthStore extends Omit<AuthState, "refreshToken"> {
  // Store refreshToken as property (from AuthState)
  refreshToken: string | null;
  // Actions
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshTokenAction: () => Promise<void>; // Method to refresh token
  updateUser: (user: Partial<User>) => void;
  checkPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
  hasAllPermissions: (permissions: Permission[]) => boolean;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // Initial state (AuthState properties)
      user: null,
      accessToken: null,
      refreshToken: null as string | null, // Property for storing refresh token
      isAuthenticated: false,
      isLoading: false,
      permissions: {},

      // Login
      login: async (credentials: LoginCredentials) => {
        set({ isLoading: true });
        try {
          const response = await authService.login(credentials);
          const user: User = mapAuthUser(response.user);
          const permissions = buildPermissionSetFromRole(response.user.role);
          
          // Tokens are now in httpOnly cookies, not in response
          // We don't store them in state or localStorage for security
          set({
            user,
            accessToken: null, // Not stored - in httpOnly cookie
            refreshToken: null, // Not stored - in httpOnly cookie
            isAuthenticated: true,
            isLoading: false,
            permissions,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      // Register
      register: async (_data: RegisterData) => {
        set({ isLoading: true });
        set({ isLoading: false });
        throw new AuthError(
          "RegistrationDisabled",
          "Self-service user registration is disabled. Please contact your administrator."
        );
      },

      // Logout
      logout: async () => {
        try {
          // Call logout endpoint - cookies are sent automatically
          // Backend will clear httpOnly cookies
          await authService.logout();
        } catch (error) {
          // Continue with logout even if API call fails
          console.warn("Logout API call failed, continuing with local logout:", error);
        } finally {
          // Always clear local state
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
            isLoading: false,
            permissions: {},
          });

          if (typeof window !== "undefined") {
            // Clear any fallback token storage
            sessionStorage.removeItem("accessToken");
            // Cookies are cleared by backend, but clear any legacy cookies
            document.cookie = "auth_token=; path=/; max-age=0";
          }
        }
      },

      // Refresh token (method)
      refreshTokenAction: async () => {
        try {
          // Call refresh endpoint - refresh token comes from httpOnly cookie
          await authService.refreshToken();
          // Token is updated in httpOnly cookie by backend
          // No need to update state - cookie is automatically sent with requests
        } catch (error) {
          // Refresh failed, logout user
          get().logout();
          throw error;
        }
      },

      // Update user
      updateUser: (userData: Partial<User>) => {
        const { user } = get();
        if (!user) return;

        const updatedUser = { ...user, ...userData };
        const permissions = buildPermissionSetFromRole(updatedUser.role);

        set({
          user: updatedUser,
          permissions,
        });
      },

      // Check single permission
      checkPermission: (permission: Permission): boolean => {
        const { permissions } = get();
        return permissions[permission] === true;
      },

      // Check if user has any of the permissions
      hasAnyPermission: (permissions: Permission[]): boolean => {
        const { checkPermission } = get();
        return permissions.some((perm) => checkPermission(perm));
      },

      // Check if user has all permissions
      hasAllPermissions: (permissions: Permission[]): boolean => {
        const { checkPermission } = get();
        return permissions.every((perm) => checkPermission(perm));
      },

      // Initialize auth state (check for existing session)
      initialize: async () => {
        // Only run on client side
        if (typeof window === "undefined") {
          set({ isLoading: false });
          return;
        }

        // Get current state to check if we have a persisted user
        const currentState = get();
        const hasPersistedUser = !!currentState.user;

        set({ isLoading: true });
        try {
          // Try to get current user - cookies are sent automatically
          // If cookies exist and are valid, this will succeed
          const response = await authService.getCurrentUser();
          const user: User = mapAuthUser(response.user);
          const permissions = buildPermissionSetFromRole(response.user.role);
          
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            permissions,
          });
        } catch (error: any) {
          // No valid session - cookies are invalid, expired, or don't exist
          // This is normal for users who haven't logged in yet
          // Don't log errors for 401/403 as they're expected for unauthenticated users
          const isAuthError = error?.response?.status === 401 || 
                             error?.response?.status === 403 ||
                             error?.isAuthError;
          
          // Check for server errors in multiple places:
          // 1. Original error object (from API client)
          // 2. Wrapped AuthError object (from normalizeAuthError)
          // 3. Response status code
          const isServerError = error?.response?.status >= 500 && error?.response?.status < 600 ||
                               error?.isServerError ||
                               (error instanceof Error && (error as any)?.isServerError);
          
          if (isServerError) {
            // Server error - keep current auth state, just mark as not loading
            // If we have a persisted user, assume they're still authenticated
            // User might still be authenticated, server is just temporarily unavailable
            console.warn("Server error during auth initialization - keeping current session:", {
              status: error?.response?.status,
              message: error?.message,
              hasPersistedUser,
            });
            
            // If we have a persisted user, keep them authenticated
            // This prevents redirects during server outages
            if (hasPersistedUser) {
              set({
                isAuthenticated: true, // Keep authenticated if we have persisted user
                isLoading: false,
              });
            } else {
              // No persisted user, just mark as not loading
              set({
                isLoading: false,
              });
            }
            return;
          }
          
          if (!isAuthError) {
            // Only log unexpected errors
            console.warn("Auth initialization error:", error);
          }

          // Clear any fallback token storage
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("accessToken");
            // Clear any legacy cookies
            document.cookie = "auth_token=; path=/; max-age=0";
          }
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
            isLoading: false,
            permissions: {},
          });
        }
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        user: state.user,
        // Don't persist tokens - they're in httpOnly cookies
      }),
    }
  )
);

