"use client";

/**
 * ItemFormBasicDetailsSection
 * Extracted from ItemForm to keep main component lean.
 * Handles the "Basic Details" fields: name, SKU, unit, returnable.
 */

import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import { cn } from "@/lib/utils";
import type { ItemFormValues } from "../types/item";

export interface ItemFormBasicDetailsSectionProps {
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  getFieldError: (field: string) => string | undefined;
  isSubmitting: boolean;
  units: Array<{ id: string; name: string; code?: string | null }>;
  unitsLoading: boolean;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
}

export function ItemFormBasicDetailsSection({
  values,
  setValue,
  getFieldError,
  isSubmitting,
  units,
  unitsLoading,
  registerSectionRef,
}: ItemFormBasicDetailsSectionProps) {
  return (
    <section
      id="section-basics"
      ref={registerSectionRef("section-basics")}
      className="scroll-mt-32"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#5f0f40] rounded-full"></div>
        <div className="border border-[#5f0f40]/25 bg-[#5f0f40]/5 rounded-lg p-6">
          <FormSection
            title="Basic Details"
            required
            description="Foundational identifiers used across the system."
            className="border-none p-0"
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
                error={getFieldError("sku")}
                hint="Unique stock keeping unit"
                htmlFor="sku"
              >
                <input
                  id="sku"
                  type="text"
                  value={values.sku}
                  onChange={(e) => setValue("sku", e.target.value)}
                  className={cn(
                    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                    "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                    getFieldError("sku") && "border-error"
                  )}
                  placeholder="e.g., ASP-100-001"
                  disabled={isSubmitting}
                />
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

              <div className="flex items-center gap-2 md:col-span-2">
                <input
                  id="returnable"
                  type="checkbox"
                  checked={values.returnable}
                  onChange={(e) => setValue("returnable", e.target.checked as any)}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-border text-primary"
                />
                <label htmlFor="returnable" className="text-sm font-medium">
                  Returnable Item
                </label>
              </div>
            </div>
          </FormSection>
        </div>
      </div>
    </section>
  );
}


