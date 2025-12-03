/**
 * Step 4: Inventory Settings
 * Configure defaults and alerts
 */

"use client";

import { useState } from "react";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";

interface Step4SettingsProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step4Settings({ onComplete, onSkip }: Step4SettingsProps) {
  const [settings, setSettings] = useState({
    defaultMinStock: "10",
    defaultMaxStock: "100",
    expiryAlertDays: "30",
    lowStockNotification: true,
  });

  const handleSave = () => {
    onComplete({ settings });
  };

  return (
    <div className="space-y-6">
      <div className="bg-success/5 border-l-2 border-success rounded p-3">
        <p className="text-sm text-foreground">
          <strong>Almost done!</strong> Configure default settings for your inventory. You can change these anytime.
        </p>
      </div>

      <FormSection title="Stock Level Defaults">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Default Min Stock Level">
            <input
              type="number"
              value={settings.defaultMinStock}
              onChange={(e) => setSettings({ ...settings, defaultMinStock: e.target.value })}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
          <FormField label="Default Max Stock Level">
            <input
              type="number"
              value={settings.defaultMaxStock}
              onChange={(e) => setSettings({ ...settings, defaultMaxStock: e.target.value })}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Alerts & Notifications">
        <div className="space-y-4">
          <FormField label="Expiry Alert (Days Before)">
            <input
              type="number"
              value={settings.expiryAlertDays}
              onChange={(e) => setSettings({ ...settings, expiryAlertDays: e.target.value })}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Get notified this many days before items expire
            </p>
          </FormField>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="lowStockNotification"
              checked={settings.lowStockNotification}
              onChange={(e) =>
                setSettings({ ...settings, lowStockNotification: e.target.checked })
              }
              className="h-4 w-4 rounded border-border text-primary"
            />
            <label htmlFor="lowStockNotification" className="text-sm font-medium">
              Enable low stock notifications
            </label>
          </div>
        </div>
      </FormSection>

      <div className="flex justify-end pt-4 border-t border-border">
        <Button variant="primary" onClick={handleSave}>
          Complete Setup
        </Button>
      </div>
    </div>
  );
}

