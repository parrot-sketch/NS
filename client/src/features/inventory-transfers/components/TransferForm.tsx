/**
 * Location Transfer Form Component
 * Form for creating location transfers
 */

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, X, ArrowRightLeft, AlertCircle } from "lucide-react";
import { useCreateTransfer } from "../hooks/useTransfers";
import { useLocations, useDefaultLocation } from "@/features/locations/hooks/useLocations";
import { useProducts } from "@/features/items/hooks/useProducts";
import ProductSelector from "@/features/items/components/ProductSelector";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { CreateLocationTransferData } from "@/services/locationTransferService";

export interface TransferFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface TransferItemForm {
  productId: string;
  quantity: number;
  notes?: string;
  lots?: Array<{
    lotId: string;
    quantity: number;
  }>;
}

export default function TransferForm({ onSuccess, onCancel }: TransferFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const sourceLocationIdFromQuery = searchParams.get("sourceLocationId") || "";

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    sourceLocationId: string;
    destinationLocationId: string;
    requestReason?: string;
    requestNotes?: string;
    internalNotes?: string;
  }>({
    sourceLocationId: sourceLocationIdFromQuery,
    destinationLocationId: "",
    requestReason: "",
    requestNotes: "",
    internalNotes: "",
  });

  const [items, setItems] = useState<TransferItemForm[]>([]);

  // Fetch locations
  const {
    locations,
    isLoading: isLoadingLocations,
  } = useLocations({ autoFetch: true, initialParams: { limit: 100, isActive: true } });

  const { data: defaultLocation } = useDefaultLocation();

  // Fetch products for source location (to check stock availability)
  const {
    products,
    isLoading: isLoadingProducts,
  } = useProducts({
    context: "inventory_adjust", // Use same context as adjustments
    locationId: formData.sourceLocationId || undefined,
    limit: 100,
  });

  // Helper: get current stock for a product at source location
  const getSourceStock = useCallback(
    (productId: string): number => {
      const product: any = products.find((p: any) => p.id === productId);
      if (!product) return 0;

      const invStatus = product.inventoryStatus as
        | {
            totalQuantity: number;
            locations: Array<{ locationId: string; quantity: number; availableQuantity: number }>;
          }
        | null
        | undefined;

      if (formData.sourceLocationId && invStatus?.locations) {
        const loc = invStatus.locations.find((l) => l.locationId === formData.sourceLocationId);
        if (loc) return loc.availableQuantity || loc.quantity || 0;
        return 0;
      }

      if (!formData.sourceLocationId && invStatus?.totalQuantity != null) {
        return invStatus.totalQuantity;
      }
      return typeof product.stockQuantity === "number" ? product.stockQuantity : 0;
    },
    [products, formData.sourceLocationId]
  );

  // Set default source location if provided in query or use default location
  useEffect(() => {
    if (!formData.sourceLocationId && defaultLocation?.id) {
      setFormData((prev) => ({ ...prev, sourceLocationId: defaultLocation.id }));
    }
  }, [defaultLocation, formData.sourceLocationId]);

  const createMutation = useCreateTransfer();
  const isSubmitting = createMutation.isPending;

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

  const handleItemChange = useCallback((index: number, field: keyof TransferItemForm, value: any) => {
    setItems((prev) => {
      const newItems = [...prev];
      const item = { ...newItems[index] };
      
      if (field === "productId") {
        item.productId = value;
        // Reset quantity when product changes
        item.quantity = 0;
        item.lots = undefined;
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
  }, [errors]);

  const handleAddItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        productId: "",
        quantity: 0,
        notes: "",
      },
    ]);
  }, []);

  const handleRemoveItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.sourceLocationId) {
      newErrors.sourceLocationId = "Source location is required";
    }

    if (!formData.destinationLocationId) {
      newErrors.destinationLocationId = "Destination location is required";
    }

    if (formData.sourceLocationId === formData.destinationLocationId) {
      newErrors.destinationLocationId = "Destination must be different from source";
    }

    if (items.length === 0) {
      newErrors.items = "At least one item is required";
    }

    items.forEach((item, index) => {
      if (!item.productId) {
        newErrors[`item_${index}_productId`] = "Product is required";
      }
      if (item.quantity <= 0) {
        newErrors[`item_${index}_quantity`] = "Quantity must be greater than 0";
      } else {
        // Validate stock availability
        const availableStock = getSourceStock(item.productId);
        if (availableStock < item.quantity) {
          newErrors[`item_${index}_quantity`] = `Insufficient stock. Available: ${availableStock}`;
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, items, getSourceStock]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const submitData: CreateLocationTransferData = {
      sourceLocationId: formData.sourceLocationId,
      destinationLocationId: formData.destinationLocationId,
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        notes: item.notes || undefined,
        lots: item.lots && item.lots.length > 0 ? item.lots : undefined,
      })),
      requestReason: formData.requestReason || undefined,
      requestNotes: formData.requestNotes || undefined,
      internalNotes: formData.internalNotes || undefined,
    };

    createMutation.mutate(submitData, {
      onSuccess: (createdTransfer) => {
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/inventory/transfers/${createdTransfer.id}`);
        }
      },
      onError: (error: any) => {
        console.error("Create transfer error:", error);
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
          setErrors({ general: error?.message || "Failed to create transfer" });
        }
      },
    });
  }, [formData, items, validate, createMutation, onSuccess, returnTo, router]);

  const sourceLocation = locations.find((loc) => loc.id === formData.sourceLocationId);
  const destinationLocation = locations.find((loc) => loc.id === formData.destinationLocationId);

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {errors.general && (
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive flex items-start gap-2">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{errors.general}</span>
        </div>
      )}

      {/* Location Selection */}
      <FormSection title="Transfer Locations">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField
            label="Source Location"
            required
            error={errors.sourceLocationId}
          >
            <select
              value={formData.sourceLocationId}
              onChange={(e) => handleChange("sourceLocationId", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting || isLoadingLocations}
            >
              <option value="">
                {isLoadingLocations ? "Loading locations..." : "Select source location"}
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

          <FormField
            label="Destination Location"
            required
            error={errors.destinationLocationId}
          >
            <select
              value={formData.destinationLocationId}
              onChange={(e) => handleChange("destinationLocationId", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting || isLoadingLocations}
            >
              <option value="">
                {isLoadingLocations ? "Loading locations..." : "Select destination location"}
              </option>
              {locations
                .filter((loc) => loc.id !== formData.sourceLocationId)
                .map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                    {location.code ? ` (${location.code})` : ""}
                    {!location.isActive ? " (Inactive)" : ""}
                  </option>
                ))}
            </select>
          </FormField>
        </div>

        {sourceLocation && destinationLocation && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3">
            <ArrowRightLeft className="h-4 w-4 text-primary" />
            <span className="text-sm text-muted-foreground">
              Transferring from <span className="font-medium text-foreground">{sourceLocation.name}</span> to{" "}
              <span className="font-medium text-foreground">{destinationLocation.name}</span>
            </span>
          </div>
        )}
      </FormSection>

      {/* Transfer Items */}
      <FormSection title="Transfer Items" required>
        {errors.items && (
          <div className="mb-4 text-sm text-error">{errors.items}</div>
        )}

        <div className="space-y-4" style={{ position: 'relative' }}>
          {items.map((item, index) => {
            const selectedProduct = products.find((p) => p.id === item.productId);
            const availableStock = item.productId ? getSourceStock(item.productId) : 0;
            const isInsufficient = item.quantity > availableStock;

            return (
              <div
                key={index}
                className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start p-6 border border-border rounded-lg bg-card"
                style={{ position: 'relative' }}
              >
                <div className="lg:col-span-5" style={{ position: 'relative' }}>
                  <FormField
                    label="Product"
                    required
                    error={errors[`item_${index}_productId`]}
                  >
                    <ProductSelector
                      value={item.productId}
                      onChange={(productId) => {
                        handleItemChange(index, "productId", productId);
                      }}
                      context="inventory_adjust"
                      locationId={formData.sourceLocationId || undefined}
                      disabled={isSubmitting || isLoadingProducts || !formData.sourceLocationId}
                    />
                  </FormField>
                  {selectedProduct && formData.sourceLocationId && (
                    <div className="mt-2 text-xs text-muted-foreground">
                      Available: <span className="font-medium">{availableStock}</span>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-3">
                  <FormField
                    label="Quantity"
                    required
                    error={errors[`item_${index}_quantity`]}
                  >
                    <input
                      type="number"
                      min="1"
                      value={item.quantity || ""}
                      onChange={(e) => handleItemChange(index, "quantity", parseInt(e.target.value) || 0)}
                      placeholder="0"
                      className={cn(
                        "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20",
                        isInsufficient && "border-error"
                      )}
                      disabled={isSubmitting || !item.productId}
                    />
                  </FormField>
                  {isInsufficient && (
                    <div className="mt-1 text-xs text-error flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Insufficient stock
                    </div>
                  )}
                </div>

                <div className="lg:col-span-3">
                  <FormField
                    label="Notes"
                    error={errors[`item_${index}_notes`]}
                  >
                    <input
                      type="text"
                      value={item.notes || ""}
                      onChange={(e) => handleItemChange(index, "notes", e.target.value)}
                      placeholder="Item notes..."
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      disabled={isSubmitting}
                    />
                  </FormField>
                </div>

                <div className="lg:col-span-1 flex items-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                    disabled={isSubmitting}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleAddItem}
          disabled={isSubmitting || !formData.sourceLocationId}
          className="mt-4"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </FormSection>

      {/* Transfer Details */}
      <FormSection title="Transfer Details">
        <FormField
          label="Request Reason"
          error={errors.requestReason}
        >
          <input
            type="text"
            value={formData.requestReason || ""}
            onChange={(e) => handleChange("requestReason", e.target.value)}
            placeholder="e.g., Restocking pharmacy, Emergency supply, etc."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            disabled={isSubmitting}
          />
        </FormField>

        <FormField
          label="Request Notes"
          error={errors.requestNotes}
        >
          <textarea
            value={formData.requestNotes || ""}
            onChange={(e) => handleChange("requestNotes", e.target.value)}
            placeholder="Additional notes about this transfer request..."
            rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            disabled={isSubmitting}
          />
        </FormField>
      </FormSection>

      {/* Internal Notes (Optional) */}
      <FormSection title="Additional Information (Optional)">
        <FormField
          label="Internal Notes"
          error={errors.internalNotes}
        >
          <textarea
            value={formData.internalNotes || ""}
            onChange={(e) => handleChange("internalNotes", e.target.value)}
            placeholder="Internal notes (not visible to requesters)..."
            rows={2}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            disabled={isSubmitting}
          />
        </FormField>
        <p className="mt-2 text-xs text-muted-foreground">
          Note: Tracking information (tracking number, carrier, estimated arrival) can be added when shipping the transfer.
        </p>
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
          disabled={isSubmitting || items.length === 0}
        >
          {isSubmitting ? "Creating..." : "Create Transfer"}
        </Button>
      </div>
    </form>
  );
}

