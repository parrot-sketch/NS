"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { notificationPreferencesService, type NotificationPreferences, type NotificationDigestFrequency } from "@/services/notificationPreferencesService";
import Button from "@/components/ui/Button";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";

const DIGEST_OPTIONS: Array<{ value: NotificationDigestFrequency; label: string }> = [
  { value: "NONE", label: "No summary emails" },
  { value: "DAILY", label: "Daily summary" },
  { value: "WEEKLY", label: "Weekly summary" },
];

export default function NotificationPreferencesForm() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: () => notificationPreferencesService.getMyPreferences(),
    staleTime: 5 * 60_000,
  });

  const [form, setForm] = useState<NotificationPreferences | null>(null);

  useEffect(() => {
    if (data && !form) {
      setForm(data);
    }
  }, [data, form]);

  const mutation = useMutation({
    mutationFn: (payload: Partial<NotificationPreferences>) =>
      notificationPreferencesService.updateMyPreferences(payload),
    onSuccess: (updated) => {
      setForm(updated);
    },
  });

  const handleChange = <K extends keyof NotificationPreferences>(key: K, value: NotificationPreferences[K]) => {
    if (!form) return;
    setForm({ ...form, [key]: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    mutation.mutate(form);
  };

  if (isLoading && !form) {
    return <div className="p-4 text-sm text-muted-foreground">Loading notification preferences…</div>;
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-destructive">
        Error loading notification preferences. Please try again later.
      </div>
    );
  }

  if (!form) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <FormSection title="Delivery channels">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormField label="In-app notifications">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.inAppEnabled}
                onChange={(e) => handleChange("inAppEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
              />
              <span className="text-sm text-muted-foreground">
                Show alerts in the bell menu and notifications page.
              </span>
            </div>
          </FormField>

          <FormField label="Email alerts">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.emailEnabled}
                onChange={(e) => handleChange("emailEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
              />
              <span className="text-sm text-muted-foreground">
                Allow alerts to be sent by email.
              </span>
            </div>
          </FormField>

          <FormField label="SMS alerts">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.smsEnabled}
                onChange={(e) => handleChange("smsEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
              />
              <span className="text-sm text-muted-foreground">
                Allow critical alerts by SMS (when configured).
              </span>
            </div>
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Critical alerts">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Critical via email">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.criticalViaEmail}
                onChange={(e) => handleChange("criticalViaEmail", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
              />
              <span className="text-sm text-muted-foreground">
                Always send CRITICAL alerts to my email when available.
              </span>
            </div>
          </FormField>

          <FormField label="Critical via SMS">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.criticalViaSms}
                onChange={(e) => handleChange("criticalViaSms", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
              />
              <span className="text-sm text-muted-foreground">
                Allow CRITICAL alerts to be sent by SMS.
              </span>
            </div>
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Digest frequency">
        <FormField label="Summary emails">
          <select
            value={form.digestFrequency}
            onChange={(e) => handleChange("digestFrequency", e.target.value as NotificationDigestFrequency)}
            className="w-full max-w-xs rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {DIGEST_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted-foreground">
            Controls how often we bundle lower-priority alerts into an email summary.
          </p>
        </FormField>
      </FormSection>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={mutation.isPending}>
          {mutation.isPending ? "Saving…" : "Save preferences"}
        </Button>
      </div>
    </form>
  );
}



