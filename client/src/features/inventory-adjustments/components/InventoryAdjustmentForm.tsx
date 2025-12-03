/**
 * Inventory Adjustment Form Component
 * Form for creating/editing inventory adjustments
 */

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X, Trash2 } from "lucide-react";
import { inventoryAdjustmentService, type CreateInventoryAdjustmentData } from "@/services/inventoryAdjustmentService";
import { useInventoryAdjustment, useCreateInventoryAdjustment, useUpdateInventoryAdjustment } from "../hooks/useInventoryAdjustments";
import { useLocations, useDefaultLocation } from "@/features/locations/hooks/useLocations";
import { useProducts } from "@/features/items/hooks/useProducts";
import ProductSelector from "@/features/items/components/ProductSelector";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface InventoryAdjustmentFormProps {
  adjustmentId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface AdjustmentItemForm {
  productId: string;
  locationId: string;
  quantityBefore: number;
  quantityAfter: number;
  reason?: string;
}

export default function InventoryAdjustmentForm({ adjustmentId, onSuccess, onCancel }: InventoryAdjustmentFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");
  const productIdFromQuery = searchParams.get("productId") || "";

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    adjustmentDate: string;
    reason?: string;
    notes?: string;
  }>({
    adjustmentDate: new Date().toISOString().split("T")[0],
    reason: "",
    notes: "",
  });

  const [items, setItems] = useState<AdjustmentItemForm[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>("");

  // Use the new useProducts hook with inventory_adjust context
  // This automatically filters products that have stock or have been stocked before
  const {
    products,
    isLoading: isLoadingProducts,
  } = useProducts({
    context: "inventory_adjust",
    locationId: selectedLocationId || undefined,
    limit: 100,
  });

  // Helper: get current stock for a product at a specific location
  const getLocationStock = useCallback(
    (productId: string, locationId?: string | null): number => {
      const product: any = products.find((p: any) => p.id === productId);
      if (!product) return 0;

      const invStatus = product.inventoryStatus as
        | {
            totalQuantity: number;
            locations: Array<{ locationId: string; quantity: number }>;
          }
        | null
        | undefined;

      // If a specific location is provided, only use that location's quantity.
      // If the product has no record for that location, treat current stock as 0 there.
      if (locationId && invStatus?.locations) {
        const loc = invStatus.locations.find((l) => l.locationId === locationId);
        if (loc) return loc.quantity;
        return 0;
      }

      // No location specified: fall back to total quantity,
      // then to deprecated global stockQuantity.
      if (!locationId && invStatus?.totalQuantity != null) {
        return invStatus.totalQuantity;
      }
      return typeof product.stockQuantity === "number" ? product.stockQuantity : 0;
    },
    [products]
  );

  // Fetch locations (active only) and default location
  const {
    locations,
    isLoading: isLoadingLocations,
  } = useLocations({ autoFetch: true, initialParams: { limit: 100, isActive: true } });

  const { data: defaultLocation } = useDefaultLocation();

  // Load adjustment data if editing
  const { data: adjustment, isLoading: isLoadingAdjustment } = useInventoryAdjustment(adjustmentId || null);

  // Update form when adjustment loads
  useEffect(() => {
    if (adjustment) {
      setFormData({
        adjustmentDate: adjustment.adjustmentDate
          ? new Date(adjustment.adjustmentDate).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        reason: adjustment.reason || "",
        notes: adjustment.notes || "",
      });

      if (adjustment.items && adjustment.items.length > 0) {
        // Assume all lines share the same location for now; use first item's location
        const firstLocationId = adjustment.items[0].locationId;
        setSelectedLocationId(firstLocationId);

        setItems(
          adjustment.items.map((item) => ({
            productId: item.productId,
            locationId: item.locationId,
            quantityBefore: item.quantityBefore,
            quantityAfter: item.quantityAfter,
            reason: item.reason || "",
          }))
        );
      }
    }
  }, [adjustment]);

  // For new adjustments, default location and optional product from query
  useEffect(() => {
    if (!adjustmentId) {
      const effectiveLocationId = selectedLocationId || defaultLocation?.id || "";
      if (!selectedLocationId && defaultLocation?.id) {
        setSelectedLocationId(defaultLocation.id);
      }

      if (productIdFromQuery && items.length === 0 && products.length > 0) {
        const stock = getLocationStock(productIdFromQuery, effectiveLocationId);
        setItems([
          {
            productId: productIdFromQuery,
            locationId: effectiveLocationId,
            quantityBefore: stock,
            quantityAfter: stock,
            reason: "",
          },
        ]);
      }
    }
  }, [
    adjustmentId,
    defaultLocation,
    productIdFromQuery,
    products,
    items.length,
    selectedLocationId,
    getLocationStock,
  ]);

  // When the header location changes, update current stock for any untouched lines
  useEffect(() => {
    if (!selectedLocationId || items.length === 0) return;

    setItems((prev) =>
      prev.map((item) => {
        if (!item.productId) return item;

        // If user hasn't edited the line (before === after), treat it as auto-calculated
        if (item.quantityBefore !== item.quantityAfter) return item;

        const stock = getLocationStock(item.productId, selectedLocationId);
        return {
          ...item,
          locationId: selectedLocationId,
          quantityBefore: stock,
          quantityAfter: stock,
        };
      })
    );
  }, [selectedLocationId, items.length, getLocationStock]);

  const createMutation = useCreateInventoryAdjustment();
  const updateMutation = useUpdateInventoryAdjustment();

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingAdjustment;

  const handleChange = useCallback((field: keyof typeof formData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  }, [errors]);

  const handleItemChange = useCallback((index: number, field: keyof AdjustmentItemForm, value: any) => {
    setItems((prev) => {
      const newItems = [...prev];
      const item = { ...newItems[index] };
      
      if (field === "productId") {
        item.productId = value;
        const effectiveLocationId = item.locationId || selectedLocationId || defaultLocation?.id || null;
        const stock = value ? getLocationStock(value, effectiveLocationId) : 0;
        item.quantityBefore = stock;
        item.quantityAfter = stock;
      } else if (field === "locationId") {
        item.locationId = value;
        if (item.productId) {
          const stock = getLocationStock(item.productId, value);
          item.quantityBefore = stock;
          item.quantityAfter = stock;
        }
      } else {
        (item as Record<string, any>)[field] = value;
      }
      
      newItems[index] = item;
      return newItems;
    });

    const errorKey = `item_${index}_${field}`;
    if (errors[errorKey]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      });
    }
  }, [errors, products]);

  const handleAddItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        productId: "",
        locationId: selectedLocationId || defaultLocation?.id || "",
        quantityBefore: 0,
        quantityAfter: 0,
        reason: "",
      },
    ]);
  }, [selectedLocationId, defaultLocation]);

  const handleRemoveItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.adjustmentDate) {
      newErrors.adjustmentDate = "Adjustment date is required";
    }

    if (items.length === 0) {
      newErrors.items = "At least one item is required";
    }

    if (!selectedLocationId) {
      newErrors.locationId = "Location is required";
    }

    items.forEach((item, index) => {
      if (!item.productId) {
        newErrors[`item_${index}_productId`] = "Product is required";
      }
      const effectiveLocationId = item.locationId || selectedLocationId;
      if (!effectiveLocationId) {
        newErrors[`item_${index}_locationId`] = "Location is required";
      }
      if (item.quantityAfter < 0) {
        newErrors[`item_${index}_quantityAfter`] = "Quantity after must be 0 or greater";
      }
      if (item.quantityBefore === item.quantityAfter) {
        newErrors[`item_${index}_quantityAfter`] = "Quantity after must be different from quantity before";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, items]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const submitData: CreateInventoryAdjustmentData = {
      adjustmentDate: formData.adjustmentDate,
      reason: formData.reason || undefined,
      notes: formData.notes || undefined,
      items: items.map((item) => ({
        productId: item.productId,
        locationId: item.locationId || selectedLocationId,
        quantityBefore: item.quantityBefore,
        quantityAfter: item.quantityAfter,
        reason: item.reason || undefined,
      })),
    };

    if (adjustmentId) {
      updateMutation.mutate(
        { id: adjustmentId, data: { reason: formData.reason, notes: formData.notes } },
        {
          onSuccess: () => {
            onSuccess?.();
            if (returnTo) {
              router.push(returnTo);
            } else {
              router.push(`/inventory/adjustments/${adjustmentId}`);
            }
          },
          onError: (error: any) => {
            console.error("Update adjustment error:", error);
            const errorResponse = error?.response?.data;
            if (errorResponse?.message) {
              setErrors({ general: errorResponse.message });
            } else {
              setErrors({ general: error?.message || "Failed to update adjustment" });
            }
          },
        }
      );
    } else {
      createMutation.mutate(submitData, {
        onSuccess: (createdAdjustment) => {
          onSuccess?.();
          if (returnTo) {
            router.push(returnTo);
          } else {
            router.push(`/inventory/adjustments/${createdAdjustment.id}`);
          }
        },
        onError: (error: any) => {
          console.error("Create adjustment error:", error);
          const errorResponse = error?.response?.data;
          if (errorResponse?.message) {
            if (Array.isArray(errorResponse.message)) {
              const validationErrors: Record<string, string> = {};
              errorResponse.message.forEach((err: any) => {
                if (err.property) {
                  validationErrors[err.property] = err.constraints
                    ? (Object.values(err.constraints)[0] as string)
                    : "Invalid value";
                }
              });
              setErrors(validationErrors);
            } else {
              setErrors({ general: errorResponse.message });
            }
          } else {
            setErrors({ general: error?.message || "Failed to create adjustment" });
          }
        },
      });
    }
  }, [formData, items, validate, adjustmentId, createMutation, updateMutation, onSuccess, returnTo, router]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-12 bg-muted animate-pulse rounded-lg" />
        <div className="h-64 bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {errors.general && (
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          {errors.general}
        </div>
      )}

      {/* Basic Information */}
      <FormSection title="Adjustment Information">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <FormField
            label="Adjustment Date"
            required
            error={errors.adjustmentDate}
          >
            <input
              type="date"
              value={formData.adjustmentDate}
              onChange={(e) => handleChange("adjustmentDate", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Reason"
            error={errors.reason}
          >
            <input
              type="text"
              value={formData.reason || ""}
              onChange={(e) => handleChange("reason", e.target.value)}
              placeholder="e.g., Stock count discrepancy, Damage, etc."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Location"
            required
            error={errors.locationId}
          >
            <select
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting || isLoadingLocations}
            >
              <option value="">
                {isLoadingLocations ? "Loading locations..." : "Select a location"}
              </option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                  {location.code ? ` (${location.code})` : ""}
                  {!location.isActive ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField
          label="Notes"
          error={errors.notes}
        >
          <textarea
            value={formData.notes || ""}
            onChange={(e) => handleChange("notes", e.target.value)}
            placeholder="Additional notes about this adjustment..."
            rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            disabled={isSubmitting}
          />
        </FormField>
      </FormSection>

      {/* Adjustment Items */}
      <FormSection title="Adjustment Items" required>
        {errors.items && (
          <div className="mb-4 text-sm text-error">{errors.items}</div>
        )}

        <div className="space-y-4">
          {items.map((item, index) => {
            const selectedProduct = products.find((p) => p.id === item.productId);
            const quantityChange = item.quantityAfter - item.quantityBefore;
            const isIncrease = quantityChange > 0;

            return (
              <div
                key={index}
                className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start p-6 border border-border rounded-lg bg-card"
              >
                <div className="lg:col-span-4">
                  <FormField
                    label="Product"
                    required
                    error={errors[`item_${index}_productId`]}
                  >
                    <ProductSelector
                      value={item.productId}
                      onChange={(productId, product) => {
                        handleItemChange(index, "productId", productId);
                        if (product && selectedLocationId) {
                          const currentStock = getLocationStock(product.id, selectedLocationId);
                          handleItemChange(index, "quantityBefore", currentStock);
                          handleItemChange(index, "quantityAfter", currentStock);
                        }
                      }}
                      context="inventory_adjust"
                      locationId={selectedLocationId || undefined}
                      disabled={isSubmitting || isLoadingProducts}
                      error={errors[`item_${index}_productId`]}
                      placeholder="Search and select a product..."
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {selectedLocationId
                        ? "Showing products with stock at this location"
                        : "Select a location first to see products"}
                    </p>
                  </FormField>
                </div>

                <div className="lg:col-span-2">
                  <FormField
                    label="Current Stock"
                    error={errors[`item_${index}_quantityBefore`]}
                  >
                    <input
                      type="number"
                      min="0"
                      value={item.quantityBefore}
                      onChange={(e) => handleItemChange(index, "quantityBefore", parseInt(e.target.value) || 0)}
                      className="w-full rounded-lg border border-border bg-muted px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      disabled={isSubmitting || !item.productId}
                      readOnly
                    />
                  </FormField>
                </div>

                <div className="lg:col-span-2">
                  <FormField
                    label="New Stock"
                    required
                    error={errors[`item_${index}_quantityAfter`]}
                  >
                    <input
                      type="number"
                      min="0"
                      value={item.quantityAfter}
                      onChange={(e) => handleItemChange(index, "quantityAfter", parseInt(e.target.value) || 0)}
                      className={cn(
                        "w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20",
                        isIncrease
                          ? "border-success-300 bg-success-50/50 dark:bg-success-950/20"
                          : "border-error-300 bg-error-50/50 dark:bg-error-950/20"
                      )}
                      disabled={isSubmitting || !item.productId}
                    />
                  </FormField>
                </div>

                <div className="lg:col-span-2">
                  <FormField label="Change">
                    <div className={cn(
                      "flex items-center gap-1 px-3 py-2 rounded-lg border",
                      isIncrease
                        ? "border-success-300 bg-success-50/50 dark:bg-success-950/20 text-success-700 dark:text-success-300"
                        : "border-error-300 bg-error-50/50 dark:bg-error-950/20 text-error-700 dark:text-error-300"
                    )}>
                      <span className="font-semibold">
                        {isIncrease ? "+" : ""}{quantityChange}
                      </span>
                    </div>
                  </FormField>
                </div>

                <div className="lg:col-span-2">
                  <FormField
                    label="Reason"
                    error={errors[`item_${index}_reason`]}
                  >
                    <input
                      type="text"
                      value={item.reason || ""}
                      onChange={(e) => handleItemChange(index, "reason", e.target.value)}
                      placeholder="Item-specific reason"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      disabled={isSubmitting}
                    />
                  </FormField>
                </div>

                <div className="lg:col-span-12 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                    disabled={isSubmitting}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAddItem}
          disabled={isSubmitting}
          className="mt-4"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Item
        </Button>
      </FormSection>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-4 pt-6 border-t border-border">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          variant="default"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving..." : adjustmentId ? "Update Adjustment" : "Create Adjustment"}
        </Button>
      </div>
    </form>
  );
}

