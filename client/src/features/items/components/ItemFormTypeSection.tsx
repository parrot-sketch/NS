"use client";

/**
 * ItemFormTypeSection
 * Handles the "Type" selection (Goods vs Service).
 */

import FormSection from "@/components/forms/FormSection";
import type { ItemFormValues } from "../types/item";

export interface ItemFormTypeSectionProps {
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  isSubmitting: boolean;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
}

export function ItemFormTypeSection({
  values,
  setValue,
  isSubmitting,
  registerSectionRef,
}: ItemFormTypeSectionProps) {
  return (
    <section
      id="section-type"
      ref={registerSectionRef("section-type")}
      className="scroll-mt-24"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#9a031e] rounded-full"></div>
        <div className="border border-[#9a031e]/25 bg-[#9a031e]/5 rounded-lg p-6">
          <FormSection
            title="Type"
            required
            description="Specify whether you're adding a physical good or a service."
            className="border-none p-0"
          >
            <div className="flex gap-6">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="type"
                  value="GOODS"
                  checked={values.type === "GOODS"}
                  onChange={(e) => setValue("type", e.target.value as any)}
                  disabled={isSubmitting}
                  className="h-4 w-4 text-primary"
                />
                <span className="text-sm font-medium">Goods</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="type"
                  value="SERVICE"
                  checked={values.type === "SERVICE"}
                  onChange={(e) => setValue("type", e.target.value as any)}
                  disabled={isSubmitting}
                  className="h-4 w-4 text-primary"
                />
                <span className="text-sm font-medium">Service</span>
              </label>
            </div>
          </FormSection>
        </div>
      </div>
    </section>
  );
}


