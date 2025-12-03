"use client";

import Link from "next/link";
import Button from "@/components/ui/Button";

export default function MaintenancePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="max-w-lg space-y-6 rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Temporary notice</p>
        <h1 className="text-3xl font-bold text-foreground">Dashboard temporarily unavailable</h1>
        <p className="text-muted-foreground">
          The application is currently running in authentication-only mode while we investigate a
          production issue. You can still sign in to validate credentials, but other features are
          disabled for now.
        </p>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Need assistance? Contact{" "}
            <a className="text-primary underline" href="mailto:support@medinventory.com">
              support@medinventory.com
            </a>
          </p>
          <Link href="/auth/login">
            <Button variant="outline" className="w-full">
              Return to Login
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}


