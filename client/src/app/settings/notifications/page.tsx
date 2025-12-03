"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import NotificationPreferencesForm from "@/features/settings/components/NotificationPreferencesForm";

export default function NotificationSettingsPage() {
  return (
    <DashboardLayout>
      <div className="container mx-auto px-6 py-8 max-width-5xl space-y-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Notification Preferences</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose how you want to be notified about inventory, purchases, and other system events.
            </p>
          </div>
        </div>

        <NotificationPreferencesForm />
      </div>
    </DashboardLayout>
  );
}



