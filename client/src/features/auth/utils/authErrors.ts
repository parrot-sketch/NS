import axios, { AxiosError } from "axios";
import type { AuthErrorReason, AuthErrorShape } from "@/types/auth";

interface AuthErrorOptions {
  status?: number;
  details?: unknown;
}

export class AuthError extends Error implements AuthErrorShape {
  public readonly reason: AuthErrorReason;
  public readonly status?: number;
  public readonly details?: unknown;
  public readonly isAuthError = true;
  public readonly isServerError?: boolean; // Preserve server error flag

  constructor(reason: AuthErrorReason, message: string, options: AuthErrorOptions & { isServerError?: boolean } = {}) {
    super(message);
    this.reason = reason;
    this.status = options.status;
    this.details = options.details;
    this.isServerError = options.isServerError;
    this.name = "AuthError";
  }
}

const MESSAGE_MATCHERS: Array<{ match: RegExp; reason: AuthErrorReason }> = [
  { match: /invalid email or password/i, reason: "InvalidCredentials" },
  { match: /account.*locked/i, reason: "AccountLocked" },
  { match: /deactivated/i, reason: "AccountDisabled" },
  { match: /verify your email/i, reason: "EmailNotVerified" },
  { match: /too many failed login attempts/i, reason: "AccountLocked" },
  { match: /too many requests/i, reason: "TooManyRequests" },
];

function mapMessageToReason(message: string | undefined, fallback: AuthErrorReason): AuthErrorReason {
  if (!message) return fallback;
  const matcher = MESSAGE_MATCHERS.find((m) => m.match.test(message));
  return matcher ? matcher.reason : fallback;
}

function fromAxiosError(error: AxiosError): AuthError {
  const status = error.response?.status;
  const backendMessage =
    (error.response?.data as any)?.message ||
    (typeof error.response?.data === "string" ? error.response?.data : undefined) ||
    error.message;

  // Preserve server error flag from original error
  const isServerError = (error as any)?.isServerError || (status >= 500 && status < 600);

  if (!status) {
    return new AuthError("NetworkError", backendMessage || "Network error", {
      details: error.toJSON(),
      isServerError: false, // Network errors are not server errors
    });
  }

  if (status === 401) {
    const reason = mapMessageToReason(backendMessage, "SessionExpired");
    return new AuthError(reason, backendMessage || "Unauthorized", {
      status,
      details: error.response?.data,
      isServerError: false,
    });
  }

  if (status === 403) {
    return new AuthError("AccessDenied", backendMessage || "Access denied", {
      status,
      details: error.response?.data,
      isServerError: false,
    });
  }

  if (status === 429) {
    return new AuthError("TooManyRequests", backendMessage || "Too many requests", {
      status,
      details: error.response?.data,
      isServerError: false,
    });
  }

  if (status >= 400 && status < 500) {
    return new AuthError("ValidationError", backendMessage || "Invalid request", {
      status,
      details: error.response?.data,
      isServerError: false,
    });
  }

  // 5xx errors are server errors
  return new AuthError("Unknown", backendMessage || "Unexpected error", {
    status,
    details: error.response?.data,
    isServerError: isServerError,
  });
}

export function normalizeAuthError(error: unknown, fallbackReason: AuthErrorReason = "Unknown"): AuthError {
  if (error instanceof AuthError) {
    return error; // Already normalized, preserve all flags
  }

  if (axios.isAxiosError(error)) {
    return fromAxiosError(error); // This will preserve isServerError
  }

  if (error instanceof Error) {
    // Preserve isServerError if it exists on the error
    const isServerError = (error as any)?.isServerError;
    return new AuthError(fallbackReason, error.message, { isServerError });
  }

  return new AuthError(fallbackReason, "An unknown authentication error occurred");
}




