"use client";

/**
 * QuickItemForm Component
 * Lightweight item creation form for fast catalog onboarding
 * Uses the same useItemForm hook as the full ItemForm but exposes only core fields.
 */

import { useEffect, useMemo, useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useItemForm } from "../hooks/useItemForm";
import { referenceDataService } from "@/services/referenceDataService";
import { productService } from "@/services/productService";
import type { Product as CatalogProduct } from "@/types";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface QuickItemFormProps {
  onSuccess?: () => void;
}

export default function QuickItemForm({ onSuccess }: QuickItemFormProps) {
  // Track selected catalog product ID - when set, we're in update mode
  const [selectedCatalogProductId, setSelectedCatalogProductId] = useState<string | undefined>();

  const {
    values,
    errors,
    isSubmitting,
    isLoading,
    setValue,
    handleSubmit,
    hasErrors,
  } = useItemForm({
    itemId: selectedCatalogProductId, // Pass catalog product ID to enable update mode
    onSuccess: () => {
      onSuccess?.();
    },
  });

  // Fetch minimal reference data needed for quick add
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => referenceDataService.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: units = [], isLoading: unitsLoading } = useQuery({
    queryKey: ["units"],
    queryFn: () => referenceDataService.getUnits(),
    staleTime: 5 * 60 * 1000,
  });

  // Fetch product catalog (KEMSA + manually created products)
  const { data: catalogProductsRaw = [], isLoading: isCatalogLoading } = useQuery({
    queryKey: ["catalog-products", { limit: 100 }],
    queryFn: async () => {
      const response = await productService.getProducts({ limit: 100 });

      if (response && typeof response === "object") {
        // PaginatedResponse<Product>
        if ("data" in response && Array.isArray((response as any).data)) {
          return (response as any).data;
        }
        // Legacy list response { items: [...] }
        if ("items" in response && Array.isArray((response as any).items)) {
          return (response as any).items;
        }
      }

      return [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const catalogProducts = useMemo(
    () => catalogProductsRaw as CatalogProduct[],
    [catalogProductsRaw]
  );

  // Choose a sensible default unit (prefer PCS, then any COUNT unit, then first unit)
  const defaultUnitCode = useMemo(() => {
    if (!units || units.length === 0) return "";
    const byCode = units.find((u) => u.code === "PCS");
    if (byCode) return byCode.code || byCode.name;
    const countUnit = units.find((u) => u.type === "COUNT");
    if (countUnit) return countUnit.code || countUnit.name;
    const first = units[0];
    return first.code || first.name;
  }, [units]);

  // Prefill unit for new items when user hasn't chosen anything yet
  useEffect(() => {
    if (!values.unit && defaultUnitCode) {
      setValue("unit", defaultUnitCode);
    }
  }, [values.unit, defaultUnitCode, setValue]);

  // Map category name to ProductCategory enum
  const mapCategoryToEnum = (categoryName: string): string => {
    const mapping: Record<string, string> = {
      Medication: "MEDICATION",
      "Medical Device": "MEDICAL_DEVICE",
      Consumable: "CONSUMABLE",
      Equipment: "EQUIPMENT",
      Supply: "SUPPLY",
      Diagnostic: "MEDICAL_DEVICE",
      Surgical: "EQUIPMENT",
      "Personal Protective Equipment": "SUPPLY",
      Laboratory: "EQUIPMENT",
      Emergency: "SUPPLY",
    };
    return mapping[categoryName] || "OTHER";
  };

  const getFieldError = (field: string) => {
    return errors.find((e) => e.field === field)?.message;
  };

  // Prefill helper when selecting from product catalog
  const handleCatalogProductSelect = useCallback(
    (productId: string) => {
      if (!productId) {
        // Clear selection - switch back to create mode
        setSelectedCatalogProductId(undefined);
        return;
      }

      const product = catalogProducts.find((p) => p.id === productId);
      if (!product) return;

      // Set the selected product ID to enable update mode
      // The useItemForm hook will automatically load the existing item data
      // when itemId is set, so we just need to set the ID
      setSelectedCatalogProductId(productId);
    },
    [catalogProducts]
  );

  // Show loading when switching to update mode (catalog product selected)
  const isSwitchingToUpdateMode = selectedCatalogProductId && isLoading;

  if (isLoading && !selectedCatalogProductId) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">Loading form...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-foreground">Quick Add Item</h1>
          <p className="text-sm text-muted-foreground">
            Capture the essentials now. You can enrich clinical and financial details later from
            the item details page.
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.history.back()}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" form="quick-item-form" variant="primary" disabled={isSubmitting}>
            {isSubmitting
              ? "Saving..."
              : selectedCatalogProductId
              ? "Update Item"
              : "Save Item"}
          </Button>
        </div>
      </div>

      <form id="quick-item-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Optional: Prefill from existing product catalog */}
        {catalogProducts.length > 0 && (
          <FormSection
            title="Product Catalog (Optional)"
            description="Select an existing catalog product to update it, or leave empty to create a new item. Use a different SKU if you want to create a new variant."
          >
            <FormField label="Catalog Product">
              <select
                value={selectedCatalogProductId || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  handleCatalogProductSelect(value);
                }}
                disabled={isSubmitting || isCatalogLoading}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                <option value="">
                  {isCatalogLoading ? "Loading catalog..." : "Select from catalog (or leave empty to create new)"}
                </option>
                {catalogProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              {selectedCatalogProductId && (
                <p className="text-xs text-info mt-1 flex items-center gap-1">
                  {isSwitchingToUpdateMode ? (
                    <>
                      <span className="animate-spin">⏳</span>
                      Loading item data...
                    </>
                  ) : (
                    <>
                      <span>✓</span>
                      Updating existing item. Changes will be saved to the selected catalog product. SKU cannot be changed.
                    </>
                  )}
                </p>
              )}
            </FormField>
          </FormSection>
        )}

        {/* Basic Details */}
        <FormSection
          title="Basic Details"
          required
          description="Core identifiers used across inventory, purchasing, and dispensing."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              label="Name"
              required
              error={getFieldError("name")}
              htmlFor="name"
              className="md:col-span-2"
            >
              <input
                id="name"
                type="text"
                value={values.name}
                onChange={(e) => setValue("name", e.target.value)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                  "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                  getFieldError("name") && "border-error"
                )}
                placeholder="e.g., Aspirin 100mg Tablets"
                disabled={isSubmitting}
              />
            </FormField>

            <FormField
              label="SKU"
              required
              error={getFieldError("sku")}
              htmlFor="sku"
              hint={selectedCatalogProductId ? "SKU cannot be changed when updating an existing item" : "Unique stock keeping unit"}
            >
              <input
                id="sku"
                type="text"
                value={values.sku}
                onChange={(e) => setValue("sku", e.target.value)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                  "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                  getFieldError("sku") && "border-error",
                  selectedCatalogProductId && "bg-muted cursor-not-allowed"
                )}
                placeholder="e.g., ASP-100-001"
                disabled={isSubmitting || !!selectedCatalogProductId}
                readOnly={!!selectedCatalogProductId}
              />
            </FormField>

            <FormField
              label="Category"
              required
              error={getFieldError("category")}
              htmlFor="category"
            >
              <select
                id="category"
                value={values.category}
                onChange={(e) => setValue("category", e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                disabled={isSubmitting || categoriesLoading}
              >
                <option value="">Select a category</option>
                {categories.map((cat) => {
                  const enumValue = mapCategoryToEnum(cat.name);
                  return (
                    <option key={cat.id} value={enumValue}>
                      {cat.name}
                    </option>
                  );
                })}
              </select>
            </FormField>

            <FormField
              label="Unit"
              required
              error={getFieldError("unit")}
              htmlFor="unit"
            >
              <select
                id="unit"
                value={values.unit}
                onChange={(e) => setValue("unit", e.target.value)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                  "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                  getFieldError("unit") && "border-error"
                )}
                disabled={isSubmitting || unitsLoading}
              >
                <option value="">Select a unit</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.code || unit.name}>
                    {unit.name} ({unit.code})
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </FormSection>

        {/* Pricing & Inventory */}
        <FormSection
          title="Pricing & Inventory"
          required
          description="Set how this item is valued and tracked on hand."
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField
                label="Selling Price"
                required
                error={getFieldError("sellingPrice")}
                htmlFor="sellingPrice"
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <input
                    id="sellingPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={values.sellingPrice}
                    onChange={(e) => setValue("sellingPrice", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm",
                      "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                      getFieldError("sellingPrice") && "border-error"
                    )}
                    placeholder="0.00"
                    disabled={isSubmitting}
                  />
                </div>
              </FormField>

              <FormField
                label="Cost Price"
                required
                error={getFieldError("costPrice")}
                htmlFor="costPrice"
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <input
                    id="costPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={values.costPrice}
                    onChange={(e) => setValue("costPrice", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm",
                      "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                      getFieldError("costPrice") && "border-error"
                    )}
                    placeholder="0.00"
                    disabled={isSubmitting}
                  />
                </div>
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField
                label="Opening Stock"
                error={getFieldError("stockQuantity")}
                htmlFor="stockQuantity"
                hint="You can fine-tune by location later via adjustments and receiving."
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
                label="Reorder Point"
                error={getFieldError("reorderPoint")}
                htmlFor="reorderPoint"
                hint="Alert when stock falls below this level."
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
                label="Status"
                required
                htmlFor="status"
              >
                <select
                  id="status"
                  value={values.status}
                  onChange={(e) => setValue("status", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="DISCONTINUED">Discontinued</option>
                  <option value="EXPIRED">Expired</option>
                </select>
              </FormField>
            </div>
          </div>
        </FormSection>

        {/* Validation Error Summary */}
        {hasErrors && errors.length > 0 && (
          <div className="border border-error bg-error/10 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-error font-semibold">
              <span>⚠</span>
              <span>
                {errors.length} validation {errors.length === 1 ? "error" : "errors"}:
              </span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-sm text-error/90 ml-6">
              {errors.map((error, index) => {
                // Get field label for better UX
                const fieldLabels: Record<string, string> = {
                  sku: "SKU",
                  name: "Name",
                  category: "Category",
                  unit: "Unit",
                  unitPrice: "Unit Price",
                  sellingPrice: "Selling Price",
                  costPrice: "Cost Price",
                  stockQuantity: "Opening Stock",
                  locationId: "Location",
                  minStockLevel: "Min Stock Level",
                  reorderPoint: "Reorder Point",
                  maxStockLevel: "Max Stock Level",
                  general: "General",
                };
                const fieldLabel = fieldLabels[error.field] || error.field;
                return (
                  <li key={index}>
                    <strong>{fieldLabel}:</strong> {error.message}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </form>

      <div className="sticky bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur py-3 mt-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className={cn(
            "text-xs",
            hasErrors ? "text-error font-medium" : "text-muted-foreground"
          )}>
            {hasErrors
              ? `⚠ Resolve ${errors.length} validation ${errors.length === 1 ? "issue" : "issues"} before saving. ${errors.filter(e => e.field !== "general").length > 0 ? "See errors above." : ""}`
              : selectedCatalogProductId
              ? "Updating existing item. Changes will be saved to the selected catalog product."
              : "You can enrich medical identifiers, accounts, and advanced settings later from the full editor."}
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.history.back()}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" form="quick-item-form" variant="primary" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : selectedCatalogProductId
                ? "Update Item"
                : "Save Item"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}


