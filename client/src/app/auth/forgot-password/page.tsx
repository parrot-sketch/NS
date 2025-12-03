/**
 * Forgot Password Page
 * Minimal, focused UX for requesting a password reset link
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import { authService } from "@/services/authService";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await authService.requestPasswordReset({ email });
      setSubmitted(true);
    } catch (err) {
      // Do not reveal whether the email exists; show a generic error
      console.error("Password reset request failed", err);
      setError("Something went wrong. Please try again in a moment.");
    } finally {
      setIsSubmitting(false);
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
            <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">Forgot password</h1>
            <p className="text-sm text-muted-foreground">
              Enter your work email and we&apos;ll send a secure link to reset your password.
            </p>
          </div>

          {submitted ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-success/30 bg-success/10 p-4 text-sm text-success">
                <p className="font-medium">Check your email</p>
                <p className="mt-1 text-xs">
                  If an account exists for <span className="font-mono">{email}</span>, a password reset link has been
                  sent.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="lg"
                className="w-full rounded-2xl"
                onClick={() => router.push("/auth/login")}
              >
                Back to sign in
              </Button>
            </div>
          ) : (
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="you@hospital.org"
                />
              </div>

              {error && (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" className="w-full rounded-2xl" disabled={isSubmitting}>
                {isSubmitting ? "Sending link..." : "Send reset link"}
              </Button>

              <button
                type="button"
                className="w-full text-center text-xs text-muted-foreground hover:text-primary"
                onClick={() => router.push("/auth/login")}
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


