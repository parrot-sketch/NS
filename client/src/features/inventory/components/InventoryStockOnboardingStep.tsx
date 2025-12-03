"use client";

/**
 * InventoryStockOnboardingStep
 * Inline onboarding for initial stock configuration.
 *
 * For now this is a lightweight, read-only guidance step:
 * - Summarizes how many products and locations exist
 * - Explains that stock is created via receives/adjustments
 * - Lets the user jump to Items if they want, and mark the step complete
 *
 * Later we can evolve this into a full per-location opening stock editor
 * that writes InventoryLocation / InventoryLot records through the
 * existing purchase receive / adjustment services.
 */

import Button from "@/components/ui/Button";
import { useItems } from "@/features/items/hooks/useItems";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { PackageSearch, MapPin, Info } from "lucide-react";

interface InventoryStockOnboardingStepProps {
  onCompleted?: () => void;
  onGoToItems?: () => void;
}

export default function InventoryStockOnboardingStep({
  onCompleted,
  onGoToItems,
}: InventoryStockOnboardingStepProps) {
  const { items, isLoading: itemsLoading, total: totalItems } = useItems({
    initialParams: { limit: 100 },
    autoFetch: true,
  });

  const {
    locations,
    isLoading: locationsLoading,
    total: totalLocations,
  } = useLocations({
    autoFetch: true,
    initialParams: { limit: 100 },
  });

  const loading = itemsLoading || locationsLoading;

  const handleComplete = () => {
    onCompleted?.();
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card/70 p-5 text-sm text-muted-foreground">
        Loading products and locations…
      </div>
    );
  }

  const productsCount = totalItems || items.length;
  const locationsCount = totalLocations || locations.length;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card/70 p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Info className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">
              Initial stock & location-aware inventory
            </h3>
            <p className="text-xs text-muted-foreground">
              Products and locations are now configured. Stock becomes
              location-aware when you receive items or adjust inventory.
              Opening balances can be entered via purchase receives or
              inventory adjustments, ensuring every movement is auditable.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <PackageSearch className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              Products ready for stock
            </span>
          </div>
          <p className="text-muted-foreground">
            {productsCount} product{productsCount === 1 ? "" : "s"} configured.
          </p>
          <p className="mt-1 text-muted-foreground">
            Use the Items list to review each product, set thresholds, and
            confirm controlled substances.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              Locations configured
            </span>
          </div>
          <p className="text-muted-foreground">
            {locationsCount} location{locationsCount === 1 ? "" : "s"} in your
            environment.
          </p>
          <p className="mt-1 text-muted-foreground">
            Receives and adjustments will allocate stock to these locations,
            creating InventoryLocation and InventoryLot records.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-muted-foreground">
          When you&apos;re ready, you can start receiving stock or adjusting
          opening balances. This step simply confirms that your catalog and
          locations are ready for location-aware inventory.
        </p>
        <div className="flex flex-wrap gap-2">
          {onGoToItems && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onGoToItems}
            >
              Review items
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleComplete}
          >
            Mark stock setup as reviewed
          </Button>
        </div>
      </div>
    </div>
  );
}





