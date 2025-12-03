/**
 * Login Page
 * User authentication page
 */

"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks";
import Button from "@/components/ui/Button";
import { getDefaultRouteForRole } from "@/config/accessControl";
import type { LoginCredentials, AuthErrorReason, AuthErrorShape } from "@/types/auth";

const DEFAULT_ERROR_MESSAGE = "Unable to sign in. Please try again.";

const ERROR_MESSAGES: Partial<Record<AuthErrorReason, string>> = {
  InvalidCredentials: "Invalid email or password. Please try again.",
  AccountLocked: "Your account is temporarily locked due to too many failed attempts. Please wait a few minutes and try again.",
  AccountDisabled: "Your account has been disabled. Contact your administrator for assistance.",
  EmailNotVerified: "Please verify your email before signing in. Check your inbox for the verification link.",
  TooManyRequests: "Too many attempts detected. Please wait a moment and try again.",
  AccessDenied: "You do not have access to this resource. Contact your administrator.",
  SessionExpired: "Your session expired. Please sign in again.",
  NetworkError: "Network error. Check your internet connection and try again.",
  RegistrationDisabled: "Self-service registration is disabled. Contact your administrator.",
};

const parseAuthError = (
  error: unknown
): { message: string; reason: AuthErrorReason } => {
  if (error && typeof error === "object" && (error as AuthErrorShape).isAuthError) {
    const authError = error as AuthErrorShape;
    const fallbackMessage = authError.message || DEFAULT_ERROR_MESSAGE;
    return {
      message: ERROR_MESSAGES[authError.reason] ?? fallbackMessage,
      reason: authError.reason,
    };
  }

  if (error instanceof Error) {
    return { message: error.message || DEFAULT_ERROR_MESSAGE, reason: "Unknown" };
  }

  return { message: DEFAULT_ERROR_MESSAGE, reason: "Unknown" };
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading, isAuthenticated, user } = useAuth();

  const [credentials, setCredentials] = useState<LoginCredentials>({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorReason, setErrorReason] = useState<AuthErrorReason | null>(null);

  const rawRedirect = searchParams.get("redirect");
  const getRoleBasedRoute = (role?: string) => getDefaultRouteForRole(role);

  useEffect(() => {
    if (!isLoading && isAuthenticated && typeof window !== "undefined") {
      const currentPath = window.location.pathname;
      if (currentPath === "/auth/login" || currentPath.startsWith("/auth/login")) {
        const finalRedirect =
          rawRedirect && !rawRedirect.startsWith("/auth/login") ? rawRedirect : getRoleBasedRoute(user?.role);

        const timer = setTimeout(() => {
          router.push(finalRedirect);
        }, 100);
        return () => clearTimeout(timer);
      }
    }
  }, [isAuthenticated, isLoading, user, rawRedirect, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorReason(null);

    try {
      await login(credentials);
      const { useAuthStore } = await import("@/stores/authStore");
      const updatedUser = useAuthStore.getState().user;

      const finalRedirect =
        rawRedirect && !rawRedirect.startsWith("/auth/login") ? rawRedirect : getRoleBasedRoute(updatedUser?.role);

      setTimeout(() => {
        router.push(finalRedirect);
      }, 300);
    } catch (err: unknown) {
      const parsed = parseAuthError(err);
      setError(parsed.message);
      setErrorReason(parsed.reason);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-border bg-card/80 p-6 shadow-lg shadow-primary/5">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">BKG</div>
              <div>
                <p className="text-sm font-semibold text-foreground">BKG-STOCK</p>
              </div>
            </div>
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">Sign in</h1>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              <p className="font-medium">{error}</p>
              {errorReason === "EmailNotVerified" && (
                <p className="mt-1 text-xs">Need a new verification link? Contact your administrator.</p>
              )}
              {errorReason === "AccountLocked" && (
                <p className="mt-1 text-xs">Too many attempts. Please wait a few minutes or contact support.</p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                Work email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={credentials.email}
                onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="you@hospital.org"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={credentials.password}
                  onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-primary"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={credentials.rememberMe}
                    onChange={(e) => setCredentials({ ...credentials, rememberMe: e.target.checked })}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                  />
                  Remember this device
                </label>
                <a href="/auth/forgot-password" className="font-medium text-primary hover:underline">
                  Forgot password?
                </a>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full rounded-2xl" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign in"}
            </Button>
          </form>

        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

