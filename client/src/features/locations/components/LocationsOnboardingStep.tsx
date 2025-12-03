"use client";

/**
 * LocationsOnboardingStep
 * Focused onboarding flow for the "Configure Locations" step.
 * Keeps everything inside the dashboard without navigating to other pages.
 */

import { useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { useLocations } from "../hooks/useLocations";
import LocationForm from "./LocationForm";
import Button from "@/components/ui/Button";

interface LocationsOnboardingStepProps {
  onCompleted?: () => void;
}

export default function LocationsOnboardingStep({ onCompleted }: LocationsOnboardingStepProps) {
  const { locations, isLoading } = useLocations({
    autoFetch: true,
    initialParams: { limit: 5 },
  });
  const [showForm, setShowForm] = useState(false);

  const handleCreated = () => {
    setShowForm(false);
    onCompleted?.();
  };

  const hasLocations = locations.length > 0;

  return (
    <div className="space-y-6">
      {!showForm && (
        <div className="rounded-xl border border-border bg-card/70 p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-foreground">
                {hasLocations ? "Review your primary locations" : "Create your first location"}
              </h3>
              <p className="text-sm text-muted-foreground">
                Locations are the backbone of all inventory activity. Start by adding at least one active storage
                point — a warehouse, pharmacy, or clinic.
              </p>
              {hasLocations && (
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {locations.slice(0, 3).map((loc) => (
                    <li key={loc.id} className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                        {loc.code.slice(0, 3).toUpperCase()}
                      </span>
                      <span className="truncate">
                        {loc.name} {loc.city ? `· ${loc.city}` : ""}
                      </span>
                    </li>
                  ))}
                  {locations.length > 3 && (
                    <li className="text-[11px] text-muted-foreground/80">
                      + {locations.length - 3} more location{locations.length - 3 === 1 ? "" : "s"}
                    </li>
                  )}
                </ul>
              )}
              <div className="pt-3">
                <Button
                  variant="primary"
                  size="sm"
                  className="inline-flex items-center gap-2"
                  onClick={() => setShowForm(true)}
                >
                  <Plus className="h-4 w-4" />
                  {hasLocations ? "Add another location" : "Create location"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="rounded-xl border border-border bg-card/80 p-5">
          <LocationForm onSuccess={handleCreated} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {isLoading && !hasLocations && !showForm && (
        <p className="text-xs text-muted-foreground">Checking for existing locations…</p>
      )}
    </div>
  );
}





