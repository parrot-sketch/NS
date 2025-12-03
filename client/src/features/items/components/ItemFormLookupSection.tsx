"use client";

/**
 * ItemFormLookupSection
 * Handles barcode / identifier quick lookup and optional scanner.
 */

import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import BarcodeScanner from "@/components/medical/BarcodeScanner";
import { ScanLine, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import type { ItemFormValues, ProductLookupResponse } from "../types/item";
import type { BarcodeData } from "../types/medical";

export type LookupStatus = "idle" | "searching" | "matched" | "not-found" | "error";

export interface ItemFormLookupSectionProps {
  isNew: boolean;
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  isSubmitting: boolean;
  showBarcodeScanner: boolean;
  onToggleScanner: () => void;
  lookupStatus: LookupStatus;
  lookupMessage: string | null;
  matchedProduct: ProductLookupResponse | null;
  onManualLookup: () => void;
  onBarcodeScan: (data: BarcodeData) => void;
  onLookupErrorMessage: (message: string) => void;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
  // New: select from existing product catalog
  catalogProducts?: Array<{ id: string; sku: string; name: string }>;
  isCatalogLoading?: boolean;
  onCatalogProductSelect?: (productId: string) => void;
}

export function ItemFormLookupSection({
  isNew,
  values,
  setValue,
  isSubmitting,
  showBarcodeScanner,
  onToggleScanner,
  lookupStatus,
  lookupMessage,
  matchedProduct,
  onManualLookup,
  onBarcodeScan,
  onLookupErrorMessage,
  registerSectionRef,
  catalogProducts,
  isCatalogLoading,
  onCatalogProductSelect,
}: ItemFormLookupSectionProps) {
  return (
    <section
      id="section-lookup"
      ref={registerSectionRef("section-lookup")}
      className="scroll-mt-24"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#0f4c5c] rounded-full"></div>
        <div className="border border-[#0f4c5c]/25 bg-[#0f4c5c]/5 rounded-lg p-6">
          <FormSection
            title="Quick Lookup"
            collapsible
            defaultCollapsed={!isNew}
            description="Scan or enter barcode to auto-fill item details"
            className="border-none p-0"
          >
            <div className="space-y-4">
              {/* Identifier inputs */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <FormField label="GTIN" htmlFor="gtin">
                  <input
                    id="gtin"
                    type="text"
                    value={values.gtin}
                    onChange={(e) => setValue("gtin", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="(01) 00312345123457"
                  />
                </FormField>
                <FormField label="NDC" htmlFor="ndc">
                  <input
                    id="ndc"
                    type="text"
                    value={values.ndc}
                    onChange={(e) => setValue("ndc", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="1234-5678-90"
                  />
                </FormField>
                <FormField label="UDI" htmlFor="udi">
                  <input
                    id="udi"
                    type="text"
                    value={values.udi}
                    onChange={(e) => setValue("udi", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="(01)00312345123457(17)251231..."
                  />
                </FormField>
              </div>

              {/* Catalog selection */}
              {onCatalogProductSelect && (catalogProducts?.length ?? 0) > 0 && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <FormField label="Product Catalog">
                    <select
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      defaultValue=""
                      disabled={isSubmitting || isCatalogLoading}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (!value) return;
                        onCatalogProductSelect(value);
                      }}
                    >
                      <option value="">
                        {isCatalogLoading
                          ? "Loading catalog..."
                          : "Select from catalog"}
                      </option>
                      {catalogProducts?.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Prefill this item from an existing catalog product, then
                      adjust pricing and inventory details before saving.
                    </p>
                  </FormField>
                </div>
              )}

              {/* Action bar */}
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onToggleScanner}
                >
                  <ScanLine className="mr-2 h-4 w-4" />
                  {showBarcodeScanner ? "Hide Scanner" : "Scan"}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={onManualLookup}
                  disabled={lookupStatus === "searching" || isSubmitting}
                >
                  {lookupStatus === "searching" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    "Lookup"
                  )}
                </Button>
                {lookupStatus && (
                  <div className="flex items-center gap-2 text-sm">
                    {lookupStatus === "matched" && (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    )}
                    {lookupStatus === "not-found" && (
                      <AlertTriangle className="h-4 w-4 text-warning" />
                    )}
                    {lookupStatus === "error" && (
                      <AlertTriangle className="h-4 w-4 text-error" />
                    )}
                    {lookupStatus === "searching" && (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    )}
                    <span className="text-xs text-muted-foreground">
                      {lookupMessage || "Ready to search"}
                    </span>
                  </div>
                )}
              </div>

              {/* Scanner */}
              {showBarcodeScanner && (
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <BarcodeScanner
                    onScan={onBarcodeScan}
                    onError={(err) => onLookupErrorMessage(err.message)}
                    disabled={isSubmitting}
                  />
                </div>
              )}

              {/* Match result */}
              {matchedProduct && lookupStatus === "matched" && (
                <div className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm text-success">
                  <p className="font-semibold">{matchedProduct.name}</p>
                  <p className="mt-0.5 text-xs text-success/80">
                    SKU {matchedProduct.sku} · {matchedProduct.brand?.name || "Unbranded"}
                  </p>
                </div>
              )}
            </div>
          </FormSection>
        </div>
      </div>
    </section>
  );
}


