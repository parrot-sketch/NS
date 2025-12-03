"use client";

/**
 * ItemFormAdditionalSection
 * Handles description, expiry date, and status.
 */

import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import type { ItemFormValues } from "../types/item";
import { PRODUCT_STATUSES } from "../constants";

export interface ItemFormAdditionalSectionProps {
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  isSubmitting: boolean;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
}

export function ItemFormAdditionalSection({
  values,
  setValue,
  isSubmitting,
  registerSectionRef,
}: ItemFormAdditionalSectionProps) {
  return (
    <section
      id="section-additional"
      ref={registerSectionRef("section-additional")}
      className="scroll-mt-32"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#9a031e] rounded-full"></div>
        <div className="border border-[#9a031e]/25 bg-[#9a031e]/5 rounded-lg p-6">
          <FormSection
            title="Additional Information"
            collapsible
            defaultCollapsed
            description="Round things out with descriptions, expiry, and status."
            className="border-none p-0"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Description" htmlFor="description">
                <textarea
                  id="description"
                  value={values.description}
                  onChange={(e) => setValue("description", e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none"
                  placeholder="General description..."
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Expiry Date" htmlFor="expiryDate">
                <input
                  id="expiryDate"
                  type="date"
                  value={values.expiryDate}
                  onChange={(e) => setValue("expiryDate", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Status" required htmlFor="status">
                <select
                  id="status"
                  value={values.status}
                  onChange={(e) => setValue("status", e.target.value as any)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  {PRODUCT_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </FormSection>
        </div>
      </div>
    </section>
  );
}


