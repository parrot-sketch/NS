"use client";

import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

export default function AccessDenied() {
  const router = useRouter();

  const handleBackToDashboard = () => {
    router.replace("/");
  };

  const handleContactSupport = () => {
    window.location.href = "mailto:support@medinventory.com";
  };

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="max-w-md space-y-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Access Restricted</p>
          <h1 className="text-3xl font-bold text-foreground">You don&apos;t have permission</h1>
          <p className="text-muted-foreground">
            Your current role doesn&apos;t allow you to view this page. If you believe this is a
            mistake, contact your administrator to update your permissions.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={handleBackToDashboard}>Go to Dashboard</Button>
          <Button variant="outline" onClick={handleContactSupport}>
            Contact Support
          </Button>
        </div>
      </div>
    </div>
  );
}

