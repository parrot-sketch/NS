/**
 * Reset Password Page
 * Minimal experience for setting a new password using a reset token
 */

"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import { authService } from "@/services/authService";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const t = searchParams.get("token");
    setToken(t);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Invalid or missing reset link. Please request a new one.");
      return;
    }

    if (!password || password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.resetPassword({
        token,
        newPassword: password,
        confirmPassword,
      });
      setSuccess(true);
    } catch (err) {
      console.error("Password reset failed", err);
      setError("This reset link is invalid or has expired. Please request a new one.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const goToLogin = () => router.push("/auth/login");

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
            <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
              {success ? "Password updated" : "Set a new password"}
            </h1>
            {!success && (
              <p className="text-sm text-muted-foreground">
                Choose a strong password you don&apos;t use elsewhere.
              </p>
            )}
          </div>

          {success ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-success/30 bg-success/10 p-4 text-sm text-success">
                <p className="font-medium">Your password has been reset</p>
                <p className="mt-1 text-xs">You can now sign in with your new password.</p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="lg"
                className="w-full rounded-2xl"
                onClick={goToLogin}
              >
                Go to sign in
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-foreground">
                  New password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="••••••••"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Repeat your password"
                />
              </div>

              {error && (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" className="w-full rounded-2xl" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Update password"}
              </Button>

              <button
                type="button"
                className="w-full text-center text-xs text-muted-foreground hover:text-primary"
                onClick={goToLogin}
              >
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="text-muted-foreground text-sm">Loading reset screen...</div>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}

