"use client";

/**
 * ItemFormIdentificationSection
 * Handles manufacturer/brand codes, barcodes, and category selection.
 */

import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import type { ItemFormValues } from "../types/item";

export interface ItemFormIdentificationSectionProps {
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  isSubmitting: boolean;
  categories: Array<{ id: string; name: string }>;
  brands: Array<{ id: string; name: string }>;
  manufacturers: Array<{ id: string; name: string }>;
  categoriesLoading: boolean;
  brandsLoading: boolean;
  manufacturersLoading: boolean;
  mapCategoryToEnum: (name: string) => string;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
}

export function ItemFormIdentificationSection({
  values,
  setValue,
  isSubmitting,
  categories,
  brands,
  manufacturers,
  categoriesLoading,
  brandsLoading,
  manufacturersLoading,
  mapCategoryToEnum,
  registerSectionRef,
}: ItemFormIdentificationSectionProps) {
  return (
    <section
      id="section-identification"
      ref={registerSectionRef("section-identification")}
      className="scroll-mt-32"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#5f0f40] rounded-full"></div>
        <div className="border border-[#5f0f40]/25 bg-[#5f0f40]/5 rounded-lg p-6">
          <FormSection
            title="Identification"
            collapsible
            defaultCollapsed
            description="Barcodes, catalogs, and compliance metadata."
            className="border-none p-0"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Manufacturer" htmlFor="manufacturer">
                <select
                  id="manufacturer"
                  value={values.manufacturer}
                  onChange={(e) => setValue("manufacturer", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting || manufacturersLoading}
                >
                  <option value="">Select a manufacturer</option>
                  {manufacturers.map((mfr) => (
                    <option key={mfr.id} value={mfr.name}>
                      {mfr.name}
                    </option>
                  ))}
                </select>
                {manufacturers.length === 0 && !manufacturersLoading && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No manufacturers yet. Add them in the inventory setup.
                  </p>
                )}
              </FormField>

              <FormField label="Brand" htmlFor="brand">
                <select
                  id="brand"
                  value={values.brand}
                  onChange={(e) => setValue("brand", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting || brandsLoading}
                >
                  <option value="">Select a brand</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.name}>
                      {brand.name}
                    </option>
                  ))}
                </select>
                {brands.length === 0 && !brandsLoading && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No brands yet. Add them in the inventory setup.
                  </p>
                )}
              </FormField>

              <FormField label="UPC" htmlFor="upc">
                <input
                  id="upc"
                  type="text"
                  value={values.upc}
                  onChange={(e) => setValue("upc", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Universal Product Code"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="MPN" htmlFor="mpn">
                <input
                  id="mpn"
                  type="text"
                  value={values.mpn}
                  onChange={(e) => setValue("mpn", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Manufacturer Part Number"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="EAN" htmlFor="ean">
                <input
                  id="ean"
                  type="text"
                  value={values.ean}
                  onChange={(e) => setValue("ean", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="European Article Number"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="ISBN" htmlFor="isbn">
                <input
                  id="isbn"
                  type="text"
                  value={values.isbn}
                  onChange={(e) => setValue("isbn", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="International Standard Book Number"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Batch Number" htmlFor="batchNumber">
                <input
                  id="batchNumber"
                  type="text"
                  value={values.batchNumber}
                  onChange={(e) => setValue("batchNumber", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Batch/Lot number"
                  disabled={isSubmitting}
                />
              </FormField>

              {/* Medical Barcode Identifiers */}
              <FormField label="GTIN" htmlFor="gtin">
                <input
                  id="gtin"
                  type="text"
                  value={values.gtin}
                  onChange={(e) => setValue("gtin", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Global Trade Item Number"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="NDC" htmlFor="ndc">
                <input
                  id="ndc"
                  type="text"
                  value={values.ndc}
                  onChange={(e) => setValue("ndc", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="National Drug Code"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="UDI" htmlFor="udi">
                <input
                  id="udi"
                  type="text"
                  value={values.udi}
                  onChange={(e) => setValue("udi", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Unique Device Identifier"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Serial Number" htmlFor="serialNumber">
                <input
                  id="serialNumber"
                  type="text"
                  value={values.serialNumber}
                  onChange={(e) => setValue("serialNumber", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Serial number"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Category" required htmlFor="category">
                <select
                  id="category"
                  value={values.category}
                  onChange={(e) => {
                    const enumValue = e.target.value;
                    setValue("category", enumValue as any);
                  }}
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
                {categories.length === 0 && !categoriesLoading && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No categories yet. Add them in the inventory setup.
                  </p>
                )}
              </FormField>
            </div>
          </FormSection>
        </div>
      </div>
    </section>
  );
}


