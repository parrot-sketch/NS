/**
 * Product Inventory View Component
 * Detailed inventory view showing stock across locations, lots, and transactions
 */

"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Package, MapPin, Calendar, TrendingUp, TrendingDown, AlertCircle, CheckCircle, Clock, Shield, ArrowDownCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { itemService } from "@/services/itemService";
import type { Item } from "../types/item";
import { format, formatDistanceToNow } from "date-fns";
import DataTable from "@/components/data-display/DataTable";
import type { ColumnDef } from "@/components/data-display/DataTable";
import { sterilizationService } from "@/services/sterilizationService";

interface ProductInventoryViewProps {
  productId: string;
  product: Item;
}

interface InventoryLocation {
  locationId: string;
  locationName: string;
  quantity: number;
  availableQuantity: number;
  reservedQuantity: number;
}

interface InventoryLot {
  id: string;
  lotNumber: string;
  locationId: string;
  locationName: string;
  quantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  expiryDate?: string | null;
  receivedDate: string;
  receivedFrom?: string | null;
}

interface InventoryTransaction {
  id: string;
  type: "INBOUND" | "OUTBOUND";
  quantity: number;
  locationId: string;
  locationName: string;
  reason: string;
  referenceId?: string;
  performedBy?: string;
  createdAt: string;
}

export default function ProductInventoryView({ productId, product }: ProductInventoryViewProps) {
  const router = useRouter();
  
  // Fetch detailed inventory data (refresh to get latest)
  const { data: inventoryData, isLoading } = useQuery({
    queryKey: ["product-inventory", productId],
    queryFn: async () => {
      // Fetch fresh product data to get latest inventory status
      const response = await itemService.getItemById(productId);
      // itemService.getItemById returns ApiResponse<Item>
      return response.data;
    },
    enabled: !!productId,
    refetchOnWindowFocus: true,
  });

  // Use fresh data if available, otherwise fall back to prop
  const currentProduct = inventoryData || product;
  const inventoryStatus = currentProduct?.inventoryStatus || product.inventoryStatus;

  const { data: sterilizationEventsData, isLoading: sterilizationLoading } = useQuery({
    queryKey: ["sterilization-events", productId],
    queryFn: () =>
      sterilizationService.getEvents({
        productId,
        limit: 5,
      }),
    enabled: !!productId,
    staleTime: 5 * 60 * 1000,
  });

  const sterilizationEvents = sterilizationEventsData?.items ?? [];

  // Calculate summary stats
  const summary = useMemo(() => {
    if (!inventoryStatus) {
      return {
        totalQuantity: 0,
        totalAvailable: 0,
        totalReserved: 0,
        locationCount: 0,
        isLowStock: false,
        isOutOfStock: false,
      };
    }

    const isLowStock = product.minStockLevel > 0 && inventoryStatus.totalAvailable < product.minStockLevel;
    const isOutOfStock = inventoryStatus.totalAvailable === 0;

    return {
      totalQuantity: inventoryStatus.totalQuantity,
      totalAvailable: inventoryStatus.totalAvailable,
      totalReserved: inventoryStatus.totalReserved,
      locationCount: inventoryStatus.locations.length,
      isLowStock,
      isOutOfStock,
    };
  }, [inventoryStatus, product.minStockLevel]);

  // Location columns
  const locationColumns: ColumnDef<InventoryLocation>[] = useMemo(
    () => [
      {
        id: "location",
        header: "Location",
        cell: (row) => (
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{row.locationName}</span>
          </div>
        ),
      },
      {
        id: "totalQuantity",
        header: "Total Quantity",
        accessorKey: "quantity",
        sortable: true,
        cell: (row) => (
          <span className="font-semibold text-foreground">{row.quantity}</span>
        ),
      },
      {
        id: "available",
        header: "Available",
        accessorKey: "availableQuantity",
        sortable: true,
        cell: (row) => (
          <span className={cn(
            "font-medium",
            row.availableQuantity === 0 && "text-error",
            row.availableQuantity > 0 && row.availableQuantity < (product.minStockLevel || 0) && "text-warning"
          )}>
            {row.availableQuantity}
          </span>
        ),
      },
      {
        id: "reserved",
        header: "Reserved",
        accessorKey: "reservedQuantity",
        sortable: true,
        cell: (row) => (
          <span className="text-muted-foreground">{row.reservedQuantity}</span>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: (row) => {
          const isLow = product.minStockLevel > 0 && row.availableQuantity < product.minStockLevel;
          const isOut = row.availableQuantity === 0;

          if (isOut) {
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-error/10 px-2 py-1 text-xs font-medium text-error">
                <AlertCircle className="h-3 w-3" />
                Out of Stock
              </span>
            );
          }
          if (isLow) {
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-1 text-xs font-medium text-warning">
                <AlertCircle className="h-3 w-3" />
                Low Stock
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-xs font-medium text-success">
              <CheckCircle className="h-3 w-3" />
              In Stock
            </span>
          );
        },
      },
    ],
    [product.minStockLevel]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">Loading inventory data...</div>
      </div>
    );
  }

  if (!inventoryStatus || inventoryStatus.locations.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Inventory Found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                This product has no inventory at any location yet.
              </p>
              <p className="text-xs text-muted-foreground mb-6">
                Receive stock to start tracking inventory for this product.
              </p>
              <Button
                variant="primary"
                onClick={() => {
                  router.push(`/purchases/receives/new?productId=${productId}&returnTo=${encodeURIComponent(`/items/${productId}?tab=inventory`)}`);
                }}
                className="inline-flex items-center gap-2"
              >
                <ArrowDownCircle className="h-4 w-4" />
                Receive Stock
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Quantity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold text-foreground">
                {summary.totalQuantity}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Available
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className={cn(
                "h-5 w-5",
                summary.isOutOfStock ? "text-error" : summary.isLowStock ? "text-warning" : "text-success"
              )} />
              <span className={cn(
                "text-2xl font-bold",
                summary.isOutOfStock ? "text-error" : summary.isLowStock ? "text-warning" : "text-foreground"
              )}>
                {summary.totalAvailable}
              </span>
            </div>
            {summary.isLowStock && !summary.isOutOfStock && (
              <p className="text-xs text-warning mt-1">
                Below minimum ({product.minStockLevel})
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Reserved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold text-foreground">
                {summary.totalReserved}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Locations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold text-foreground">
                {summary.locationCount}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {product.isControlledSubstance && (
        <Card>
          <CardHeader>
            <CardTitle>Controlled Substance Compliance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              DEA Schedule:{" "}
              <span className="font-semibold text-foreground">
                {product.deaSchedule?.replace("_", " ") || "Unspecified"}
              </span>
            </p>
            <p>
              Double Witness Required:{" "}
              <span className="font-semibold text-foreground">
                {product.requiresDoubleWitness ? "Yes" : "No"}
              </span>
            </p>
            <p>
              Ensure dispense logs capture patient, witness, and destination for every outbound movement of this product.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Inventory by Location */}
      <Card>
        <CardHeader>
          <CardTitle>Inventory by Location</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={locationColumns}
            data={inventoryStatus.locations.map(loc => ({
              locationId: loc.locationId,
              locationName: loc.locationName,
              quantity: loc.quantity,
              availableQuantity: loc.availableQuantity,
              reservedQuantity: loc.quantity - loc.availableQuantity,
            }))}
            emptyMessage="No inventory locations found"
          />
        </CardContent>
      </Card>

      {/* Lots by Location */}
      {inventoryStatus.locations.some(loc => loc.lots && loc.lots.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Lots by Location</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Detailed lot/batch information with expiry dates and quantities
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {inventoryStatus.locations
                .filter(loc => loc.lots && loc.lots.length > 0)
                .map((location) => (
                  <div key={location.locationId} className="space-y-3">
                    <div className="flex items-center gap-2 pb-2 border-b border-border">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <h3 className="font-semibold text-foreground">{location.locationName}</h3>
                      <span className="text-xs text-muted-foreground">
                        ({location.lots?.length || 0} {location.lots?.length === 1 ? 'lot' : 'lots'})
                      </span>
                    </div>
                    <div className="space-y-2">
                      {location.lots?.map((lot) => {
                        const isExpired = lot.expiryDate 
                          ? new Date(lot.expiryDate) < new Date() 
                          : false;
                        const isExpiringSoon = lot.expiryDate 
                          ? new Date(lot.expiryDate) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) 
                          : false;
                        
                        return (
                          <div
                            key={lot.id}
                            className={cn(
                              "border rounded-lg p-4 space-y-2",
                              isExpired ? "border-error bg-error/5" : isExpiringSoon ? "border-warning bg-warning/5" : "border-border bg-muted/30"
                            )}
                          >
                            <div className="flex items-start justify-between">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-foreground">Lot: {lot.lotNumber}</span>
                                  {isExpired && (
                                    <span className="text-xs px-2 py-0.5 rounded bg-error text-error-foreground">
                                      Expired
                                    </span>
                                  )}
                                  {isExpiringSoon && !isExpired && (
                                    <span className="text-xs px-2 py-0.5 rounded bg-warning text-warning-foreground">
                                      Expiring Soon
                                    </span>
                                  )}
                                </div>
                                {lot.manufacturerLotNumber && (
                                  <p className="text-xs text-muted-foreground">
                                    Manufacturer Lot: {lot.manufacturerLotNumber}
                                  </p>
                                )}
                              </div>
                              <div className="text-right space-y-1">
                                <div className="flex items-center gap-4 text-sm">
                                  <div>
                                    <span className="text-muted-foreground">Quantity: </span>
                                    <span className="font-semibold text-foreground">{lot.quantity}</span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Available: </span>
                                    <span className={cn(
                                      "font-semibold",
                                      lot.availableQuantity === 0 ? "text-error" : "text-foreground"
                                    )}>
                                      {lot.availableQuantity}
                                    </span>
                                  </div>
                                  {lot.reservedQuantity > 0 && (
                                    <div>
                                      <span className="text-muted-foreground">Reserved: </span>
                                      <span className="font-semibold text-foreground">{lot.reservedQuantity}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-border text-xs">
                              {lot.expiryDate && (
                                <div>
                                  <span className="text-muted-foreground">Expiry: </span>
                                  <span className={cn(
                                    "font-medium",
                                    isExpired ? "text-error" : isExpiringSoon ? "text-warning" : "text-foreground"
                                  )}>
                                    {format(new Date(lot.expiryDate), "MMM dd, yyyy")}
                                  </span>
                                </div>
                              )}
                              <div>
                                <span className="text-muted-foreground">Received: </span>
                                <span className="font-medium text-foreground">
                                  {format(new Date(lot.receivedDate), "MMM dd, yyyy")}
                                </span>
                              </div>
                              {lot.receivedFrom && (
                                <div>
                                  <span className="text-muted-foreground">From: </span>
                                  <span className="font-medium text-foreground">{lot.receivedFrom}</span>
                                </div>
                              )}
                              {lot.serialNumbers && Array.isArray(lot.serialNumbers) && lot.serialNumbers.length > 0 && (
                                <div>
                                  <span className="text-muted-foreground">Serials: </span>
                                  <span className="font-medium text-foreground">
                                    {lot.serialNumbers.length} {lot.serialNumbers.length === 1 ? 'number' : 'numbers'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stock Level Indicator */}
      {product.minStockLevel > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Stock Level Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-muted-foreground">
                    Current Stock Level
                  </span>
                  <span className={cn(
                    "text-sm font-semibold",
                    summary.isOutOfStock ? "text-error" : summary.isLowStock ? "text-warning" : "text-success"
                  )}>
                    {summary.totalAvailable} / {product.minStockLevel} (min)
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full transition-all",
                      summary.isOutOfStock
                        ? "bg-error"
                        : summary.isLowStock
                        ? "bg-warning"
                        : "bg-success"
                    )}
                    style={{
                      width: `${Math.min(100, (summary.totalAvailable / (product.minStockLevel || 1)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
              {product.maxStockLevel && (
                <div className="pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">
                      Maximum Stock Level
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {product.maxStockLevel}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Sterilization History</CardTitle>
            {!product.sterilizationRequired && (
              <span className="text-xs text-muted-foreground">
                {sterilizationEvents.length === 0 ? "No events recorded" : `${sterilizationEvents.length} events`}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {sterilizationLoading ? (
            <p className="text-sm text-muted-foreground">Loading events...</p>
          ) : sterilizationEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No sterilization events logged for this product yet.
            </p>
          ) : (
            <div className="space-y-3">
              {sterilizationEvents.map((event) => (
                <div key={event.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between text-sm font-semibold text-foreground">
                    <span>{event.lotNumber}</span>
                    <span className="text-xs uppercase tracking-wide text-muted-foreground">
                      {event.method.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {event.locationName} • {formatDistanceToNow(new Date(event.sterilizedAt), { addSuffix: true })}
                  </p>
                  {event.technicianName && (
                    <p className="text-xs text-muted-foreground">
                      Technician: {event.technicianName}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

