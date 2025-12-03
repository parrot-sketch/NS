"use client";

/**
 * DashboardShell
 * Temporary minimal dashboard content to pair with the shared layout.
 * Shows a simple welcome state while we wire features incrementally.
 */

export default function DashboardShell() {
  return (
    <div className="h-full w-full bg-background">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-2xl border border-border bg-card/60 p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-foreground">Dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You&apos;re signed in. The sidebar and header are ready — we&apos;ll add live analytics
            and inventory widgets here next.
          </p>
        </div>
      </div>
    </div>
  );
}





