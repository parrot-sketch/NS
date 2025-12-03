"use client";

/**
 * ItemFormInventorySection
 * Handles inventory tracking toggle, accounts, valuation method, and thresholds.
 * Now includes location-aware stock management for multi-location inventory.
 */

import { useEffect } from "react";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import { cn } from "@/lib/utils";
import type { ItemFormValues } from "../types/item";
import { useLocations, useDefaultLocation } from "@/features/locations/hooks/useLocations";

export interface ItemFormInventorySectionProps {
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  getFieldError: (field: string) => string | undefined;
  isSubmitting: boolean;
  assetAccounts: Array<{ id: string; code?: string | null; name: string }>;
  assetAccountsLoading: boolean;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
}

export function ItemFormInventorySection({
  values,
  setValue,
  getFieldError,
  isSubmitting,
  assetAccounts,
  assetAccountsLoading,
  registerSectionRef,
}: ItemFormInventorySectionProps) {
  const inventoryAccounts = assetAccounts.filter((a) => a.code?.startsWith("12"));
  
  // Fetch locations for stock assignment
  const {
    locations,
    isLoading: isLoadingLocations,
  } = useLocations({
    autoFetch: true,
    initialParams: { limit: 100, isActive: true },
  });

  const { data: defaultLocation } = useDefaultLocation();

  // Auto-set default location when available and locationId is empty
  useEffect(() => {
    if (defaultLocation?.id && !values.locationId && values.trackInventory) {
      setValue("locationId", defaultLocation.id);
    }
  }, [defaultLocation, values.locationId, values.trackInventory, setValue]);

  // Determine if location is required (when stockQuantity > 0)
  const stockQuantity = parseInt(values.stockQuantity) || 0;
  const isLocationRequired = values.trackInventory && stockQuantity > 0;

  return (
    <section
      id="section-inventory"
      ref={registerSectionRef("section-inventory")}
      className="scroll-mt-32"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#0f4c5c] rounded-full"></div>
        <div className="border border-[#0f4c5c]/25 bg-[#0f4c5c]/5 rounded-lg p-6">
          <FormSection
            title="Inventory Tracking"
            required
            description="Configure valuation methods, alerts, and on-hand quantities."
            className="border-none p-0"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <input
                  id="trackInventory"
                  type="checkbox"
                  checked={values.trackInventory}
                  onChange={(e) => setValue("trackInventory", e.target.checked as any)}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-border text-primary"
                />
                <label htmlFor="trackInventory" className="text-sm font-medium">
                  Track Inventory for this item
                </label>
              </div>
              <p className="text-xs text-muted-foreground">
                You cannot enable/disable inventory tracking once you've created transactions for
                this item.
              </p>

              {values.trackInventory && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FormField
                    label="Inventory Account"
                    htmlFor="inventoryAccount"
                    hint="This account tracks the value of inventory on hand. Updated automatically when you receive or adjust stock."
                  >
                    <select
                      id="inventoryAccount"
                      value={values.inventoryAccount}
                      onChange={(e) => setValue("inventoryAccount", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      disabled={isSubmitting || assetAccountsLoading}
                    >
                      <option value="">Select an inventory account</option>
                      {inventoryAccounts.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.code} - {account.name}
                        </option>
                      ))}
                    </select>
                    {inventoryAccounts.length === 0 && !assetAccountsLoading && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        No inventory asset accounts found. The system will auto-configure accounts
                        if needed.
                      </p>
                    )}
                    {inventoryAccounts.length > 0 && !values.inventoryAccount && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        💡 Recommended: <strong>1200 - Inventory Asset</strong> (general) or{" "}
                        <strong>1210/1220</strong> (medications/supplies)
                      </p>
                    )}
                  </FormField>

                  <FormField 
                    label="Inventory Valuation Method" 
                    htmlFor="valuationMethod"
                    hint="Method used to calculate cost of goods sold (COGS)"
                  >
                    <select
                      id="valuationMethod"
                      value={values.valuationMethod}
                      onChange={(e) => setValue("valuationMethod", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      disabled={isSubmitting}
                    >
                      <option value="FEFO">FEFO (First Expiry First Out) - Recommended for medical inventory</option>
                      <option value="FIFO">FIFO (First In, First Out)</option>
                      <option value="LIFO">LIFO (Last In, First Out) - US only, IFRS prohibited</option>
                      <option value="WEIGHTED_AVERAGE">Weighted Average Cost</option>
                      <option value="SPECIFIC_ID">Specific Identification</option>
                      <option value="STANDARD_COST">Standard Cost</option>
                    </select>
                  </FormField>

                  <FormField
                    label="Reorder Point"
                    error={getFieldError("reorderPoint")}
                    hint="Alert when stock falls below this"
                    htmlFor="reorderPoint"
                  >
                    <input
                      id="reorderPoint"
                      type="number"
                      min="0"
                      value={values.reorderPoint}
                      onChange={(e) => setValue("reorderPoint", e.target.value)}
                      className={cn(
                        "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                        "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                        getFieldError("reorderPoint") && "border-error"
                      )}
                      placeholder="0"
                      disabled={isSubmitting}
                    />
                  </FormField>

                  <FormField
                    label="Location for Stock"
                    error={getFieldError("locationId")}
                    htmlFor="locationId"
                    required={isLocationRequired}
                    hint={isLocationRequired ? "Required when setting initial stock quantity" : "Select location where this stock will be stored"}
                  >
                    <select
                      id="locationId"
                      value={values.locationId}
                      onChange={(e) => setValue("locationId", e.target.value)}
                      className={cn(
                        "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                        "focus:outline-none focus:ring-2 focus:ring-primary",
                        getFieldError("locationId") && "border-error"
                      )}
                      disabled={isSubmitting || isLoadingLocations}
                      required={isLocationRequired}
                    >
                      <option value="">
                        {isLoadingLocations ? "Loading locations..." : "Select a location"}
                      </option>
                      {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.name}
                          {location.code ? ` (${location.code})` : ""}
                          {location.isDefault ? " - Default" : ""}
                        </option>
                      ))}
                    </select>
                    {locations.length === 0 && !isLoadingLocations && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        No locations found.{" "}
                        <a
                          href="/inventory/locations/new"
                          className="text-primary hover:underline"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Create a location
                        </a>{" "}
                        to assign stock.
                      </p>
                    )}
                    {defaultLocation && !values.locationId && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        💡 Default location: <strong>{defaultLocation.name}</strong> will be used if not specified.
                      </p>
                    )}
                  </FormField>

                  <FormField
                    label="Stock Quantity"
                    error={getFieldError("stockQuantity")}
                    htmlFor="stockQuantity"
                    hint={stockQuantity > 0 ? "Stock will be created in the selected location" : "Set to 0 to skip initial stock"}
                  >
                    <input
                      id="stockQuantity"
                      type="number"
                      min="0"
                      value={values.stockQuantity}
                      onChange={(e) => setValue("stockQuantity", e.target.value)}
                      className={cn(
                        "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                        "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                        getFieldError("stockQuantity") && "border-error"
                      )}
                      placeholder="0"
                      disabled={isSubmitting}
                    />
                  </FormField>

                  <FormField
                    label="Min Stock Level"
                    error={getFieldError("minStockLevel")}
                    htmlFor="minStockLevel"
                  >
                    <input
                      id="minStockLevel"
                      type="number"
                      min="0"
                      value={values.minStockLevel}
                      onChange={(e) => setValue("minStockLevel", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      placeholder="0"
                      disabled={isSubmitting}
                    />
                  </FormField>

                  <FormField
                    label="Max Stock Level"
                    error={getFieldError("maxStockLevel")}
                    htmlFor="maxStockLevel"
                  >
                    <input
                      id="maxStockLevel"
                      type="number"
                      min="0"
                      value={values.maxStockLevel}
                      onChange={(e) => setValue("maxStockLevel", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      placeholder="Optional"
                      disabled={isSubmitting}
                    />
                  </FormField>
                </div>
              )}

              {stockQuantity > 0 && values.locationId && (
                <div className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm text-success">
                  <strong>✓ Stock Assignment:</strong> {stockQuantity} unit{stockQuantity !== 1 ? "s" : ""} will be created in{" "}
                  <strong>{locations.find(l => l.id === values.locationId)?.name || "selected location"}</strong>.
                </div>
              )}
              {stockQuantity > 0 && !values.locationId && (
                <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-warning">
                  <strong>⚠ Location Required:</strong> Please select a location to assign the stock quantity.
                </div>
              )}
              {stockQuantity === 0 && (
                <div className="rounded-lg border border-info/40 bg-info/10 p-3 text-sm text-info">
                  <strong>NOTE:</strong> You can add opening stock here or later via inventory adjustments and receiving.
                </div>
              )}
            </div>
          </FormSection>
        </div>
      </div>
    </section>
  );
}


