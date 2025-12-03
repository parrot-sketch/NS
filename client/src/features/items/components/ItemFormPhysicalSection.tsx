"use client";

/**
 * ItemFormPhysicalSection
 * Handles physical attributes (dimensions and weight) for GOODS.
 */

import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import type { ItemFormValues } from "../types/item";

export interface ItemFormPhysicalSectionProps {
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  isSubmitting: boolean;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
}

export function ItemFormPhysicalSection({
  values,
  setValue,
  isSubmitting,
  registerSectionRef,
}: ItemFormPhysicalSectionProps) {
  return (
    <section
      id="section-physical"
      ref={registerSectionRef("section-physical")}
      className="scroll-mt-32"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#e36414] rounded-full"></div>
        <div className="border border-[#e36414]/25 bg-[#e36414]/5 rounded-lg p-6">
          <FormSection
            title="Physical Attributes"
            collapsible
            defaultCollapsed
            description="Dimensions and weight inform packaging, storage, and freight."
            className="border-none p-0"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <FormField
                  label="Dimensions (Length × Width × Height)"
                  htmlFor="dimensions"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      value={values.length}
                      onChange={(e) => setValue("length", e.target.value)}
                      placeholder="Length"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      disabled={isSubmitting}
                    />
                    <span className="text-muted-foreground">×</span>
                    <input
                      type="number"
                      step="0.01"
                      value={values.width}
                      onChange={(e) => setValue("width", e.target.value)}
                      placeholder="Width"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      disabled={isSubmitting}
                    />
                    <span className="text-muted-foreground">×</span>
                    <input
                      type="number"
                      step="0.01"
                      value={values.height}
                      onChange={(e) => setValue("height", e.target.value)}
                      placeholder="Height"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      disabled={isSubmitting}
                    />
                    <select
                      value={values.dimensionUnit}
                      onChange={(e) => setValue("dimensionUnit", e.target.value)}
                      className="w-20 rounded-lg border border-border bg-background px-2 py-2 text-sm"
                      disabled={isSubmitting}
                    >
                      <option value="cm">cm</option>
                      <option value="m">m</option>
                      <option value="in">in</option>
                      <option value="ft">ft</option>
                    </select>
                  </div>
                </FormField>
              </div>

              <FormField label="Weight" htmlFor="weight">
                <div className="flex items-center gap-2">
                  <input
                    id="weight"
                    type="number"
                    step="0.01"
                    value={values.weight}
                    onChange={(e) => setValue("weight", e.target.value)}
                    placeholder="Weight"
                    className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                  />
                  <select
                    value={values.weightUnit}
                    onChange={(e) => setValue("weightUnit", e.target.value)}
                    className="w-20 rounded-lg border border-border bg-background px-2 py-2 text-sm"
                    disabled={isSubmitting}
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="lb">lb</option>
                    <option value="oz">oz</option>
                  </select>
                </div>
              </FormField>
            </div>
          </FormSection>
        </div>
      </div>
    </section>
  );
}


