import DashboardLayout from "@/components/layout/DashboardLayout";
import Link from "next/link";
import { ShieldCheck, Bell } from "lucide-react";

export default function SettingsPage() {
  return (
    <DashboardLayout>
      <div className="container mx-auto px-6 py-8 max-w-5xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Configure system behaviour, notifications, and review audit activity.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Link
            href="/settings/audit-logs"
            className="group rounded-xl border border-border bg-card/70 p-5 transition hover:border-primary/40 hover:bg-primary/5"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Audit Logs
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  View a unified activity trail for inventory, purchases, and configuration changes.
                </p>
              </div>
            </div>
          </Link>

          <Link
            href="/settings/notifications"
            className="group rounded-xl border border-border bg-card/70 p-5 transition hover:border-primary/40 hover:bg-primary/5"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Notification Preferences
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Control how you receive alerts for inventory, purchases, and compliance events.
                </p>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}



