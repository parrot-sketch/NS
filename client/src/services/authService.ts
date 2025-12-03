/**
 * Auth Service
 * API service for authentication operations
 */

import { apiClient } from "@/lib/api/client";
import { AuthError, normalizeAuthError } from "@/features/auth/utils/authErrors";
import type {
  LoginCredentials,
  RegisterData,
  AuthUserPayload,
  AuthUserResponse,
  PasswordResetRequest,
  PasswordReset,
  PasswordChange,
  MFASetup,
  MFAVerification,
} from "@/types/auth";
import type { ApiResponse } from "@/types";

export const authService = {
  /**
   * Login with email and password
   * Tokens are set in httpOnly cookies by backend
   */
  async login(credentials: LoginCredentials): Promise<AuthUserPayload> {
    try {
      const response = await apiClient.post<AuthUserPayload>("/auth/login", credentials);
      return response;
    } catch (error) {
      throw normalizeAuthError(error, "InvalidCredentials");
    }
  },

  /**
   * Register a new user (admin only)
   * Tokens are set in httpOnly cookies by backend
   */
  async register(_data: RegisterData): Promise<AuthUserPayload> {
    throw new AuthError(
      "RegistrationDisabled",
      "Self-service user registration is disabled. Please contact your administrator."
    );
  },

  /**
   * Logout current user
   * Cookies are cleared by backend
   */
  async logout(): Promise<void> {
    try {
      // Cookies are sent automatically, no need to pass refreshToken
      await apiClient.post("/auth/logout", {});
    } catch (error) {
      // Ignore logout errors - we're logging out anyway
      console.warn("Logout API call failed, continuing with local logout:", error);
    }
  },

  /**
   * Refresh access token
   * Refresh token comes from httpOnly cookie
   */
  async refreshToken(): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        "/auth/refresh",
        {} // Empty body - refresh token comes from cookie
      );
      return response;
    } catch (error) {
      throw normalizeAuthError(error, "SessionExpired");
    }
  },

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<AuthUserPayload> {
    try {
      const response = await apiClient.get<AuthUserResponse>("/auth/me");
      return { user: response };
    } catch (error) {
      throw normalizeAuthError(error, "SessionExpired");
    }
  },

  /**
   * Request password reset
   */
  async requestPasswordReset(data: PasswordResetRequest): Promise<void> {
    try {
      await apiClient.post("/auth/password/reset-request", data);
    } catch (error) {
      throw normalizeAuthError(error, "Unknown");
    }
  },

  /**
   * Reset password with token
   */
  async resetPassword(data: PasswordReset): Promise<void> {
    try {
      await apiClient.post("/auth/password/reset", data);
    } catch (error) {
      throw normalizeAuthError(error, "Unknown");
    }
  },

  /**
   * Change password (authenticated user)
   */
  async changePassword(data: PasswordChange): Promise<void> {
    try {
      await apiClient.post("/auth/password/change", data);
    } catch (error) {
      throw normalizeAuthError(error, "Unknown");
    }
  },

  /**
   * Setup MFA
   */
  async setupMFA(): Promise<MFASetup> {
    try {
      const response = await apiClient.post<ApiResponse<MFASetup>>(
        "/auth/mfa/setup"
      );
      return response.data;
    } catch (error) {
      throw normalizeAuthError(error, "Unknown");
    }
  },

  /**
   * Verify MFA setup
   */
  async verifyMFASetup(data: MFAVerification): Promise<void> {
    try {
      await apiClient.post("/auth/mfa/verify", data);
    } catch (error) {
      throw normalizeAuthError(error, "Unknown");
    }
  },

  /**
   * Disable MFA
   */
  async disableMFA(data: MFAVerification): Promise<void> {
    try {
      await apiClient.post("/auth/mfa/disable", data);
    } catch (error) {
      throw normalizeAuthError(error, "Unknown");
    }
  },
};

