/**
 * Register Page
 * User registration page (typically admin-only)
 */

"use client";

import Button from "@/components/ui/Button";

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-border bg-card p-8 shadow-soft text-center">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              Registration Disabled
            </h1>
            <p className="text-muted-foreground">
              Self-service account creation is currently unavailable. Please contact your administrator to request access.
            </p>
          </div>

          <div className="space-y-4">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => (window.location.href = "/auth/login")}
            >
              Back to Login
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => (window.location.href = "mailto:support@medinventory.com")}
            >
              Contact Support
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}


