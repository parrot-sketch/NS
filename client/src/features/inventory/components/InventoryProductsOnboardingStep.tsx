"use client";

/**
 * InventoryProductsOnboardingStep
 * Inline onboarding flow for creating core products/items
 * without leaving the dashboard.
 *
 * Goal: give the user a focused, minimal product-create
 * experience that is wired to the medical reference data
 * (categories, units) and items service, while avoiding
 * navigation into the unfinished Items module.
 */

import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PackagePlus, ListChecks, ScanLine, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { referenceDataService } from "@/services/referenceDataService";
import { itemService } from "@/services/itemService";
import { useItems } from "@/features/items/hooks/useItems";
import type { CreateItemData, ProductCategory, ProductLookupResponse } from "@/features/items/types/item";
import { BarcodeScanner } from "@/components/medical";
import type { BarcodeData } from "@/features/items/types/medical";
import { isAxiosError } from "axios";
import { cn } from "@/lib/utils";

interface InventoryProductsOnboardingStepProps {
  onCompleted?: () => void;
}

type QuickProductFormState = {
  name: string;
  sku: string;
  categoryId: string;
  unitId: string;
  sellingPrice: string;
  trackInventory: boolean;
};

const defaultFormState: QuickProductFormState = {
  name: "",
  sku: "",
  categoryId: "",
  unitId: "",
  sellingPrice: "",
  trackInventory: true,
};

// Map human-friendly category name to backend ProductCategory enum
const mapCategoryToEnum = (categoryName: string): ProductCategory => {
  const mapping: Record<string, ProductCategory> = {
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

export default function InventoryProductsOnboardingStep({
  onCompleted,
}: InventoryProductsOnboardingStepProps) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<QuickProductFormState>(defaultFormState);
  const [errors, setErrors] = useState<Record<keyof QuickProductFormState | "general", string>>(
    {} as any
  );

  // Barcode lookup state
  const [showScanner, setShowScanner] = useState(false);
  const [gtin, setGtin] = useState("");
  const [ndc, setNdc] = useState("");
  const [udi, setUdi] = useState("");
  const [lookupStatus, setLookupStatus] = useState<
    "idle" | "searching" | "matched" | "not-found" | "error"
  >("idle");
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [matchedProduct, setMatchedProduct] = useState<ProductLookupResponse | null>(null);

  // Small snapshot of existing items so the user can see progress
  const { items, isLoading: itemsLoading, total } = useItems({
    initialParams: { limit: 5 },
    autoFetch: true,
  });

  // Reference data
  const {
    data: categories = [],
    isLoading: categoriesLoading,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () => referenceDataService.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const {
    data: units = [],
    isLoading: unitsLoading,
  } = useQuery({
    queryKey: ["units"],
    queryFn: () => referenceDataService.getUnits(),
    staleTime: 5 * 60 * 1000,
  });

  const createItem = useMutation({
    mutationFn: async (payload: CreateItemData) => {
      const response = await itemService.createItem(payload);
      return response.data;
    },
    onSuccess: async () => {
      // Refresh all item queries so onboarding progress and
      // dashboard summaries stay in sync.
      await queryClient.invalidateQueries({ queryKey: ["items"], exact: false });
      setForm(defaultFormState);
      setErrors({} as any);
      setShowForm(false);
      onCompleted?.();
    },
    onError: (error: any) => {
      // Prefer field-level errors for a better UX
      if (isAxiosError(error)) {
        const backendMessage =
          (error.response?.data as any)?.message ||
          (Array.isArray(error.response?.data) ? (error.response?.data as any)[0] : null);

        if (typeof backendMessage === "string") {
          if (backendMessage.includes("Product with SKU")) {
            setErrors((prev) => ({
              ...prev,
              sku: "This SKU already exists in your catalog. Edit that product or choose a different SKU.",
            }));
            return;
          }

          if (backendMessage.includes("Product with GTIN")) {
            setErrors((prev) => ({
              ...prev,
              general:
                "This GTIN is already linked to another product. Reuse that product instead of creating a duplicate.",
            }));
            return;
          }

          if (backendMessage.includes("Product with NDC")) {
            setErrors((prev) => ({
              ...prev,
              general:
                "This NDC is already linked to another product. Reuse that product instead of creating a duplicate.",
            }));
            return;
          }

          if (backendMessage.includes("Product with UDI")) {
            setErrors((prev) => ({
              ...prev,
              general:
                "This UDI is already linked to another product. Reuse that product instead of creating a duplicate.",
            }));
            return;
          }

          setErrors((prev) => ({ ...prev, general: backendMessage }));
          return;
        }
      }

      const message =
        (error as Error)?.message ||
        "Failed to create product";
      setErrors((prev) => ({ ...prev, general: message }));
    },
  });

  const isSaving = createItem.isPending;

  // Choose a sensible default unit (prefer PCS, then any COUNT unit, then first unit)
  const defaultUnitId = useMemo(() => {
    if (!units || units.length === 0) return "";
    const byCode = units.find((u) => u.code === "PCS");
    if (byCode) return byCode.id;
    const countUnit = units.find((u) => u.type === "COUNT");
    if (countUnit) return countUnit.id;
    return units[0].id;
  }, [units]);

  // Prefill unit when units load and the user hasn't chosen anything yet.
  useEffect(() => {
    if (!form.unitId && defaultUnitId) {
      setForm((prev) => ({ ...prev, unitId: defaultUnitId }));
    }
  }, [defaultUnitId, form.unitId]);

  // --- Barcode lookup & hydration logic ---

  const hydrateFromProduct = (product: ProductLookupResponse) => {
    // Map lookup result to quick form fields as best as possible
    const categoryIdFromProduct =
      product.category?.id ??
      categories.find((c) => c.name === product.category?.name)?.id;

    const unitIdFromProduct =
      product.unitOfMeasure?.id ??
      units.find(
        (u) =>
          u.code === product.unitOfMeasure?.code ||
          u.name === product.unitOfMeasure?.name
      )?.id;

    const resolvedCategoryId = categoryIdFromProduct ?? form.categoryId;
    const resolvedUnitId = unitIdFromProduct ?? form.unitId ?? defaultUnitId;

    setForm((prev) => ({
      ...prev,
      name: product.name || prev.name,
      sku: product.sku || prev.sku,
      categoryId: resolvedCategoryId || prev.categoryId,
      unitId: resolvedUnitId || prev.unitId,
      sellingPrice: product.unitPrice || prev.sellingPrice,
    }));
  };

  const performLookup = async (params: {
    gtin?: string | null;
    ndc?: string | null;
    udi?: string | null;
  }) => {
    const payload = {
      gtin: params.gtin?.trim() || undefined,
      ndc: params.ndc?.trim() || undefined,
      udi: params.udi?.trim() || undefined,
    };

    if (!payload.gtin && !payload.ndc && !payload.udi) {
      setLookupStatus("error");
      setLookupMessage("Provide GTIN, NDC, or UDI to search.");
      return;
    }

    setLookupStatus("searching");
    setLookupMessage("Looking up product...");

    try {
      const product = await itemService.lookupProduct(payload);
      setMatchedProduct(product);
      hydrateFromProduct(product);
      setLookupStatus("matched");
      setLookupMessage(`Matched ${product.name} (${product.sku})`);
    } catch (error) {
      setMatchedProduct(null);
      if (isAxiosError(error) && error.response?.status === 404) {
        setLookupStatus("not-found");
        setLookupMessage("No matching product found. Continue with manual entry.");
      } else {
        setLookupStatus("error");
        setLookupMessage(error instanceof Error ? error.message : "Failed to lookup product.");
      }
    }
  };

  const handleBarcodeScan = (data: BarcodeData) => {
    if (data.gtin) setGtin(data.gtin);
    if (data.ndc) setNdc(data.ndc);
    if (data.udi) setUdi(data.udi);

    setShowScanner(false);
    void performLookup({ gtin: data.gtin, ndc: data.ndc, udi: data.udi });
  };

  const handleManualLookup = () => {
    void performLookup({ gtin, ndc, udi });
  };

  const validate = (): boolean => {
    const nextErrors: Record<keyof QuickProductFormState | "general", string> = {} as any;

    if (!form.name.trim()) nextErrors.name = "Name is required";
    if (!form.sku.trim()) nextErrors.sku = "SKU is required";
    if (!form.categoryId) nextErrors.categoryId = "Category is required";
    if (!form.unitId) nextErrors.unitId = "Unit is required";

    if (form.sellingPrice.trim()) {
      const value = parseFloat(form.sellingPrice);
      if (Number.isNaN(value) || value < 0) {
        nextErrors.sellingPrice = "Price must be a valid non-negative number";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field: keyof QuickProductFormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const clone = { ...prev };
        delete clone[field];
        return clone;
      });
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!validate()) return;

    const category = categories.find((c) => c.id === form.categoryId);
    const unit = units.find((u) => u.id === form.unitId);

    const payload: CreateItemData = {
      sku: form.sku.trim(),
      name: form.name.trim(),
      description: undefined,
      category: category ? mapCategoryToEnum(category.name) : "OTHER",
      categoryId: category?.id,
      unit: unit ? unit.code || unit.name : "unit",
      unitOfMeasureId: unit?.id,
      unitPrice: form.sellingPrice.trim() ? parseFloat(form.sellingPrice) : 0,
      stockQuantity: 0,
      minStockLevel: 0,
      status: "ACTIVE",
    };

    await createItem.mutateAsync(payload);
  };

  const hasAnyItems = total > 0 || items.length > 0;

  return (
    <div className="space-y-6">
      {/* Quick barcode lookup / scanner */}
      <div className="rounded-xl border border-border bg-card/80 p-4 space-y-4">
        <div className="flex items-start gap-2">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <ScanLine className="h-4 w-4" />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-foreground">Scan or lookup product</p>
                <p className="text-[11px] text-muted-foreground">
                  Use GTIN, NDC, or UDI to reuse metadata from previously scanned products.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-medium text-foreground mb-1">GTIN</label>
                <input
                  type="text"
                  value={gtin}
                  onChange={(e) => setGtin(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="(01)00312345123457"
                  disabled={isSaving}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-foreground mb-1">NDC</label>
                <input
                  type="text"
                  value={ndc}
                  onChange={(e) => setNdc(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="1234-5678-90"
                  disabled={isSaving}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-foreground mb-1">UDI</label>
                <input
                  type="text"
                  value={udi}
                  onChange={(e) => setUdi(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="(01)...(17)..."
                  disabled={isSaving}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowScanner((prev) => !prev)}
                disabled={isSaving}
              >
                <ScanLine className="mr-1 h-4 w-4" />
                {showScanner ? "Hide scanner" : "Scan"}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleManualLookup}
                disabled={lookupStatus === "searching" || isSaving}
              >
                {lookupStatus === "searching" ? (
                  <>
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    Searching…
                  </>
                ) : (
                  "Lookup"
                )}
              </Button>

              {lookupStatus !== "idle" && lookupMessage && (
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  {lookupStatus === "matched" && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  )}
                  {lookupStatus === "not-found" && (
                    <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                  )}
                  {lookupStatus === "error" && (
                    <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                  )}
                  {lookupStatus === "searching" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  )}
                  <span>{lookupMessage}</span>
                </div>
              )}
            </div>

            {showScanner && (
              <div className="mt-2 rounded-lg border border-border bg-muted/30 p-2">
                <BarcodeScanner
                  onScan={handleBarcodeScan}
                  onError={(err) => setLookupMessage(err.message)}
                  disabled={isSaving}
                />
              </div>
            )}

            {matchedProduct && lookupStatus === "matched" && (
              <div className="mt-2 rounded-lg border border-success/40 bg-success/10 p-2 text-[11px] text-success">
                <p className="font-semibold">{matchedProduct.name}</p>
                <p className="text-success/80">
                  SKU {matchedProduct.sku}
                  {matchedProduct.brand?.name ? ` · ${matchedProduct.brand.name}` : ""}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Snapshot / summary card */}
      <div className="rounded-xl border border-border bg-card/70 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <PackagePlus className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  {hasAnyItems ? "Review your core products" : "Add your first products"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Start with a handful of high‑impact medical items — frequently used medications,
                  devices, or consumables. You can refine details later.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                <ListChecks className="h-3 w-3" />
                <span>
                  {itemsLoading ? "Loading items…" : `${total || items.length} product${(total || items.length) === 1 ? "" : "s"} configured`}
                </span>
              </div>
            </div>

            {hasAnyItems && (
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {items.slice(0, 3).map((item) => (
                  <li key={item.id} className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                      {item.sku.slice(0, 3).toUpperCase()}
                    </span>
                    <span className="truncate">
                      {item.name} · {item.unitPrice.toFixed(2)}
                    </span>
                  </li>
                ))}
                {total > 3 && (
                  <li className="text-[11px] text-muted-foreground/80">
                    + {total - 3} more product{total - 3 === 1 ? "" : "s"}
                  </li>
                )}
              </ul>
            )}

            <div className="pt-3">
              <Button
                variant="primary"
                size="sm"
                className="inline-flex items-center gap-2"
                onClick={() => setShowForm((prev) => !prev)}
              >
                <PackagePlus className="h-4 w-4" />
                {showForm ? "Hide quick create" : hasAnyItems ? "Add another product" : "Create product"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Inline quick-create form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-border bg-card/80 p-5 space-y-5"
        >
          {errors.general && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
              {errors.general}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Name <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  errors.name && "border-destructive"
                )}
                placeholder="e.g., Paracetamol 500mg tablets"
                disabled={isSaving}
              />
              {errors.name && (
                <p className="mt-1 text-[11px] text-destructive">{errors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                SKU <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => handleChange("sku", e.target.value)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  errors.sku && "border-destructive"
                )}
                placeholder="e.g., MED-0001"
                disabled={isSaving}
              />
              {errors.sku && (
                <p className="mt-1 text-[11px] text-destructive">{errors.sku}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Category <span className="text-destructive">*</span>
              </label>
              <select
                value={form.categoryId}
                onChange={(e) => handleChange("categoryId", e.target.value)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  errors.categoryId && "border-destructive"
                )}
                disabled={categoriesLoading || isSaving}
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="mt-1 text-[11px] text-destructive">{errors.categoryId}</p>
              )}
              {!categoriesLoading && categories.length === 0 && (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  No categories yet. Use the previous step to seed recommended medical categories.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Unit of measure <span className="text-destructive">*</span>
              </label>
              <select
                value={form.unitId}
                onChange={(e) => handleChange("unitId", e.target.value)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  errors.unitId && "border-destructive"
                )}
                disabled={unitsLoading || isSaving}
              >
                <option value="">Select a unit</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name} ({unit.code})
                  </option>
                ))}
              </select>
              {errors.unitId && (
                <p className="mt-1 text-[11px] text-destructive">{errors.unitId}</p>
              )}
              {!unitsLoading && units.length === 0 && (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  No units yet. Use the previous step to seed basic units of measure.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Selling price (optional)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                  $
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.sellingPrice}
                  onChange={(e) => handleChange("sellingPrice", e.target.value)}
                  className={cn(
                    "w-full rounded-lg border border-border bg-background pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                    errors.sellingPrice && "border-destructive"
                  )}
                  placeholder="0.00"
                  disabled={isSaving}
                />
              </div>
              {errors.sellingPrice && (
                <p className="mt-1 text-[11px] text-destructive">{errors.sellingPrice}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="quick-track-inventory"
                type="checkbox"
                checked={form.trackInventory}
                onChange={(e) => handleChange("trackInventory", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary"
                disabled={isSaving}
              />
              <label
                htmlFor="quick-track-inventory"
                className="text-xs font-medium text-foreground"
              >
                Track inventory for this product
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setShowForm(false);
                setForm(defaultFormState);
                setErrors({} as any);
              }}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save product"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}


