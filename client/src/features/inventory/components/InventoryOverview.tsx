/**
 * Inventory Overview
 * Enterprise-ready inventory dashboard with location awareness
 */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  Package,
  AlertTriangle,
  MapPin,
  DollarSign,
  ShieldCheck,
  Plus,
  Scale,
  ArrowRightLeft,
} from "lucide-react";
import { ModuleHeader } from "@/components/layout";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";
import DataTable, { type ColumnDef } from "@/components/data-display/DataTable";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/features/dashboard/hooks/useDashboard";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useItems } from "@/features/items/hooks/useItems";
import type { Item } from "@/features/items/types/item";
import { sterilizationService } from "@/services/sterilizationService";
import { temperatureService } from "@/services/temperatureService";
import { InventoryHeaderStatsSection } from "./InventoryHeaderStatsSection";

interface InventoryTableRow {
  id: string;
  name: string;
  sku: string;
  category: string;
  minStockLevel: number;
  displayQuantity: number;
  displayAvailable: number;
  totalQuantity: number;
  totalAvailable: number;
  status: "ok" | "low" | "out";
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const statusStyles: Record<
  InventoryTableRow["status"],
  string
> = {
  ok: "border-success-200 bg-success-50 text-success-700",
  low: "border-warning-200 bg-warning-50 text-warning-700",
  out: "border-error-200 bg-error-50 text-error-700",
};

export default function InventoryOverview() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locationIdFromUrl = searchParams.get("locationId") || undefined;
  const lowStockFromUrl = searchParams.get("lowStock") === "true";
  const [selectedLocationId, setSelectedLocationId] = useState<string | undefined>(
    locationIdFromUrl
  );
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (locationIdFromUrl !== selectedLocationId) {
      setSelectedLocationId(locationIdFromUrl);
    }
  }, [locationIdFromUrl, selectedLocationId]);

  const handleLocationChange = useCallback(
    (nextLocationId?: string) => {
      setSelectedLocationId(nextLocationId);
      const params = new URLSearchParams(searchParams.toString());
      if (nextLocationId) {
        params.set("locationId", nextLocationId);
      } else {
        params.delete("locationId");
      }
      const queryString = params.toString();
      router.replace(queryString ? `/inventory?${queryString}` : "/inventory", {
        scroll: false,
      });
    },
    [router, searchParams]
  );

  const {
    locations,
    isLoading: locationsLoading,
  } = useLocations({
    autoFetch: true,
    initialParams: { limit: 100 },
  });

  const selectedLocation = useMemo(
    () => locations.find((loc) => loc.id === selectedLocationId),
    [locations, selectedLocationId]
  );

  const {
    data: dashboardData,
    isLoading: dashboardLoading,
  } = useDashboard(selectedLocationId);

  const {
    items,
    total,
    page,
    limit,
    totalPages,
    isLoading: itemsLoading,
    error: itemsError,
    search,
    setSearch,
    goToPage,
    setLimit,
  } = useItems({
    autoFetch: true,
    initialParams: { limit: 25, sortBy: "name" },
  });

  const { data: sterilizationEventsData, isLoading: sterilizationLoading } = useQuery({
    queryKey: ["sterilization-events", selectedLocationId],
    queryFn: () =>
      sterilizationService.getEvents({
        limit: 5,
        ...(selectedLocationId ? { locationId: selectedLocationId } : {}),
      }),
  });

  const { data: temperatureReadingsData, isLoading: temperatureLoading } = useQuery({
    queryKey: ["temperature-readings", selectedLocationId],
    queryFn: () =>
      temperatureService.getReadings({
        limit: 5,
        ...(selectedLocationId ? { locationId: selectedLocationId } : {}),
      }),
    enabled: !!selectedLocationId,
  });

  const sterilizationEvents = sterilizationEventsData?.items ?? [];
  const latestTemperature = temperatureReadingsData?.items?.[0];

  const inventoryData = dashboardData?.inventory ?? {
    totalValue: 0,
    totalProducts: 0,
    lowStockCount: 0,
    recentAdjustments: 0,
    lowStockItems: [],
  };

  // Inventory overview should focus on products that actually participate in inventory,
  // not the entire reference catalog. Filter to:
  // - items that track inventory, and
  // - items that have a positive total quantity (based on InventoryLocation aggregation
  //   or, as a fallback, legacy stockQuantity > 0).
  const inventoryItems: Item[] = useMemo(
    () =>
      items.filter((item) => {
        if (item.trackInventory === false) return false;
        const totalQuantity =
          item.inventoryStatus?.totalQuantity ??
          item.stockQuantity ??
          0;
        return totalQuantity > 0;
      }),
    [items]
  );

  const tableRows: InventoryTableRow[] = useMemo(() => {
    const rows = inventoryItems.map((item) => {
      const totalQuantity =
        item.inventoryStatus?.totalQuantity ??
        item.stockQuantity ??
        0;
      const totalAvailable =
        item.inventoryStatus?.totalAvailable ?? totalQuantity;
      const locationInfo = selectedLocationId
        ? item.inventoryStatus?.locations?.find(
            (loc) => loc.locationId === selectedLocationId
          )
        : null;
      const displayQuantity = selectedLocationId
        ? locationInfo?.quantity ?? 0
        : totalQuantity;
      const displayAvailable = selectedLocationId
        ? locationInfo?.availableQuantity ?? 0
        : totalAvailable;
      const minLevel = item.minStockLevel ?? 0;
      const status: InventoryTableRow["status"] =
        displayAvailable <= 0
          ? "out"
          : displayAvailable <= minLevel
          ? "low"
          : "ok";

      return {
        id: item.id,
        name: item.name,
        sku: item.sku,
        category: item.category,
        minStockLevel: minLevel,
        displayQuantity,
        displayAvailable,
        totalQuantity,
        totalAvailable,
        status,
      };
    });
    
    // Filter by low stock if URL parameter is set
    if (lowStockFromUrl) {
      return rows.filter((row) => row.status === "low");
    }
    
    return rows;
  }, [inventoryItems, selectedLocationId, lowStockFromUrl]);

  const columns: ColumnDef<InventoryTableRow>[] = useMemo(
    () => [
      {
        id: "item",
        header: "Item",
        cell: (row) => (
          <div>
            <div className="font-medium text-foreground">{row.name}</div>
            <div className="text-xs text-muted-foreground">SKU: {row.sku}</div>
          </div>
        ),
      },
      {
        id: "category",
        header: "Category",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.category.replaceAll("_", " ")}
          </span>
        ),
      },
      {
        id: "quantity",
        header: selectedLocation
          ? `${selectedLocation.name} Stock`
          : "Total Stock",
        cell: (row) => (
          <div className="font-semibold text-foreground">
            {selectedLocation ? row.displayQuantity : row.totalQuantity}
          </div>
        ),
      },
      {
        id: "available",
        header: selectedLocation ? "Available (Location)" : "Available",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {selectedLocation ? row.displayAvailable : row.totalAvailable}
          </span>
        ),
      },
      {
        id: "min",
        header: "Min Level",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">
            {row.minStockLevel}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: (row) => (
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
              statusStyles[row.status]
            )}
          >
            {row.status === "ok"
              ? "OK"
              : row.status === "low"
              ? "Low"
              : "Out"}
          </span>
        ),
      },
    ],
    [selectedLocation]
  );

  const breadcrumbs: BreadcrumbItem[] = [{ label: "Inventory" }];

  const actions: ActionButton[] = useMemo(() => [
    {
      label: "New Item",
      onClick: () => router.push("/items/new"),
      variant: "primary",
      icon: isClient ? Plus : undefined,
    },
    {
      label: "Inventory Adjustment",
      onClick: () =>
        router.push("/inventory/adjustments/new?returnTo=/inventory"),
      variant: "outline",
      icon: isClient ? Scale : undefined,
    },
    {
      label: "New Transfer",
      onClick: () =>
        router.push(
          `/inventory/transfers/new?sourceLocationId=${selectedLocationId || ''}&returnTo=/inventory`
        ),
      variant: "outline",
      icon: isClient ? ArrowRightLeft : undefined,
    },
  ], [router, isClient, selectedLocationId]);

  const locationFilter: FilterConfig<string | "ALL"> = {
    label: "Location",
    key: "location",
    options: [
      { label: "All Locations", value: "ALL" },
      ...locations.map((location) => ({
        label: location.name,
        value: location.id,
      })),
    ],
    value: selectedLocationId || "ALL",
    defaultValue: "ALL",
    onChange: (value) =>
      handleLocationChange(value === "ALL" ? undefined : (value as string)),
    onClear: () => handleLocationChange(undefined),
  };

  const headerStats = useMemo(() => [
    {
      label: selectedLocation
        ? `${selectedLocation.name} Value`
        : "Inventory Value",
      value: currencyFormatter.format(inventoryData.totalValue || 0),
      icon: isClient ? <DollarSign className="h-4 w-4 text-primary" /> : null,
    },
    {
      label: "Products Tracked",
      value: inventoryData.totalProducts?.toLocaleString() || "0",
      icon: isClient ? <Package className="h-4 w-4 text-primary" /> : null,
    },
    {
      label: "Low Stock Alerts",
      value: inventoryData.lowStockCount?.toLocaleString() || "0",
      icon: isClient ? <AlertTriangle className="h-4 w-4 text-warning-600" /> : null,
    },
    {
      label: "Recent Adjustments",
      value: inventoryData.recentAdjustments?.toLocaleString() || "0",
      icon: isClient ? <ShieldCheck className="h-4 w-4 text-success-600" /> : null,
    },
  ], [selectedLocation, inventoryData, isClient]);

  const lowStockItems = inventoryData.lowStockItems || [];

  const getInventoryRowClassName = (row: InventoryTableRow) => {
    if (row.status === "out") {
      return "bg-[#9a031e]/8 border-l-2 border-[#9a031e]/70";
    }
    if (row.status === "low") {
      return "bg-[#fb8b24]/8 border-l-2 border-[#fb8b24]/70";
    }
    return "hover:border-l-2 hover:border-[#0f4c5c]/50";
  };

  return (
    <div className="flex flex-col">
      <ModuleHeader
        title="Inventory Overview"
        subtitle="Monitor stock levels, expirations, and low stock alerts across every location."
        breadcrumbs={breadcrumbs}
        actions={actions}
        search={{
          placeholder: "Search items, SKU, batch, or barcode",
          value: search,
          onChange: setSearch,
        }}
        filters={[locationFilter]}
        stats={headerStats}
      />

      <div className="space-y-6 px-4 py-6 lg:px-8">
        <InventoryHeaderStatsSection stats={headerStats} />

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm lg:col-span-2">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  Low Stock Alerts
                </h3>
                <p className="text-sm text-muted-foreground">
                  {selectedLocation
                    ? `Alerts scoped to ${selectedLocation.name}`
                    : "System-wide low stock notifications"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/items")}
              >
                View Items
                <Package className="ml-2 h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-3 pt-4">
              {lowStockItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {dashboardLoading
                    ? "Loading alerts..."
                    : "No low stock alerts at the moment."}
                </p>
              ) : (
                lowStockItems.slice(0, 6).map((item) => (
                  <button
                    key={item.productId}
                    onClick={() => router.push(`/items/${item.productId}`)}
                    className="flex w-full items-center justify-between rounded-lg border border-warning-200 bg-warning-50/50 px-4 py-3 text-left transition hover:bg-warning-100/60"
                  >
                    <div>
                      <p className="font-semibold text-warning-700">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        SKU: {item.productSku} • Stock {item.currentStock}/
                        {item.minStockLevel}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-warning-700">
                      -{item.deficit}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-border pb-4">
              <MapPin className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Current Scope</p>
                <p className="text-lg font-semibold text-foreground">
                  {selectedLocation
                    ? selectedLocation.name
                    : "All Locations"}
                </p>
              </div>
            </div>
            <div className="space-y-4 pt-4 text-sm text-muted-foreground">
              <p>
                Use the location filter to isolate warehouse-, pharmacy-, or
                clinic-specific inventory. Totals update automatically and
                combine with dashboard KPIs.
              </p>
              <div className="rounded-lg border border-dashed border-border p-4">
                <p className="font-medium text-foreground">Need deeper data?</p>
                <p className="mt-1">
                  Jump to the locations workspace or the main dashboard to audit
                  configuration rules, temperature requirements, and alerts.
                </p>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push("/inventory/locations")}
                  >
                    Manage Locations
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push("/")}
                  >
                    Dashboard
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Sterilization Activity</h3>
                <p className="text-sm text-muted-foreground">
                  Recent cycles {selectedLocation ? `at ${selectedLocation.name}` : "across all locations"}.
                </p>
              </div>
              <span className="text-xs text-muted-foreground">
                {sterilizationLoading ? "Loading..." : `${sterilizationEvents.length} events`}
              </span>
            </div>
            <div className="space-y-3 pt-4">
              {sterilizationLoading ? (
                <p className="text-sm text-muted-foreground">Loading sterilization events...</p>
              ) : sterilizationEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No sterilization events logged yet. Record cycles from receive or dispatch workflows.
                </p>
              ) : (
                sterilizationEvents.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-lg border border-border p-4 hover:bg-muted/40 transition"
                  >
                    <div className="flex items-center justify-between text-sm font-semibold text-foreground">
                      <span>{event.productName}</span>
                      <span className="text-xs uppercase tracking-wide text-muted-foreground">
                        {event.method.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Lot {event.lotNumber} • {formatDistanceToNow(new Date(event.sterilizedAt), { addSuffix: true })}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{event.locationName}</span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                          event.lotStatus === "STERILIZED"
                            ? "bg-success/10 text-success"
                            : event.lotStatus === "EXPIRED"
                            ? "bg-error/10 text-error"
                            : "bg-warning/10 text-warning"
                        )}
                      >
                        {event.lotStatus.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Temperature Monitoring</h3>
                <p className="text-sm text-muted-foreground">
                  Latest readings for the selected location.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/inventory/locations")}
              >
                Manage Locations
              </Button>
            </div>
            <div className="pt-4">
              {!selectedLocationId ? (
                <p className="text-sm text-muted-foreground">Select a location to view temperature logs.</p>
              ) : temperatureLoading ? (
                <p className="text-sm text-muted-foreground">Loading readings...</p>
              ) : !latestTemperature ? (
                <p className="text-sm text-muted-foreground">
                  No readings recorded yet. Capture one from the location detail page.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-bold text-foreground">
                      {latestTemperature.temperature.toFixed(1)}°
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {latestTemperature.unit === "CELSIUS" ? "C" : "F"}
                    </span>
                  </div>
                  {latestTemperature.humidity != null && (
                    <p className="text-sm text-muted-foreground">
                      Humidity: {latestTemperature.humidity.toFixed(1)}%
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Recorded {formatDistanceToNow(new Date(latestTemperature.recordedAt), { addSuffix: true })} via{" "}
                    {latestTemperature.source.toLowerCase()} source.
                  </p>
                  <div className="rounded-lg border border-dashed border-border p-3">
                    <p className="text-xs text-muted-foreground">
                      Recent entries:
                    </p>
                    <ul className="mt-2 space-y-1 text-xs">
                      {(temperatureReadingsData?.items || []).slice(0, 5).map((reading) => (
                        <li key={reading.id} className="flex items-center justify-between">
                          <span>
                            {reading.temperature.toFixed(1)}°
                            {reading.unit === "CELSIUS" ? "C" : "F"}
                          </span>
                          <span className="text-muted-foreground">
                            {formatDistanceToNow(new Date(reading.recordedAt), { addSuffix: true })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                Inventory by Item
              </h3>
              <p className="text-sm text-muted-foreground">
                {selectedLocation
                  ? `Quantities scoped to ${selectedLocation.name}`
                  : "Aggregated across every location"}
              </p>
            </div>
            {itemsError && (
              <div className="rounded-lg border border-error/40 bg-error/10 px-4 py-2 text-sm text-error">
                Failed to load inventory items. Please try again.
              </div>
            )}
          </div>

          <div className="mt-4">
            <DataTable<InventoryTableRow>
              columns={columns}
              data={tableRows}
              isLoading={itemsLoading}
              onRowClick={(row) => router.push(`/items/${row.id}`)}
              pagination={{
                page,
                pageSize: limit,
                total,
                totalPages,
                onPageChange: goToPage,
                onPageSizeChange: setLimit,
              }}
              rowActions={(row) => [
                {
                  label: "View Item",
                  onClick: () => router.push(`/items/${row.id}`),
                },
                {
                  label: "New Adjustment",
                  onClick: () =>
                    router.push(
                      `/inventory/adjustments/new?returnTo=/inventory`
                    ),
                },
              ]}
              emptyMessage={
                itemsLoading
                  ? "Loading inventory..."
                  : "No inventory items found."
              }
              rowClassName={getInventoryRowClassName}
            />
          </div>
        </section>
      </div>
    </div>
  );
}


