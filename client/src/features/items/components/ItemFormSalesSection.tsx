"use client";

/**
 * ItemFormSalesSection
 * Handles sellable toggle, selling price, sales account, description, and tax.
 */

import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import { cn } from "@/lib/utils";
import type { ItemFormValues } from "../types/item";

export interface ItemFormSalesSectionProps {
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  getFieldError: (field: string) => string | undefined;
  isSubmitting: boolean;
  revenueAccounts: Array<{ id: string; code?: string | null; name: string }>;
  revenueAccountsLoading: boolean;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
}

export function ItemFormSalesSection({
  values,
  setValue,
  getFieldError,
  isSubmitting,
  revenueAccounts,
  revenueAccountsLoading,
  registerSectionRef,
}: ItemFormSalesSectionProps) {
  return (
    <section
      id="section-sales"
      ref={registerSectionRef("section-sales")}
      className="scroll-mt-32"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#fb8b24] rounded-full"></div>
        <div className="border border-[#fb8b24]/25 bg-[#fb8b24]/5 rounded-lg p-6">
          <FormSection
            title="Sales Information"
            required
            description="Control how the item is priced, taxed, and described for sales."
            className="border-none p-0"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <input
                  id="sellable"
                  type="checkbox"
                  checked={values.sellable}
                  onChange={(e) => setValue("sellable", e.target.checked as any)}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-border text-primary"
                />
                <label htmlFor="sellable" className="text-sm font-medium">
                  Sellable
                </label>
              </div>

              {values.sellable && (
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
                    label="Sales Account"
                    htmlFor="salesAccount"
                    hint="This account tracks revenue when this product is sold. Used automatically in sales transactions."
                  >
                    <select
                      id="salesAccount"
                      value={values.salesAccount}
                      onChange={(e) => setValue("salesAccount", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      disabled={isSubmitting || revenueAccountsLoading}
                    >
                      <option value="">Select a sales account</option>
                      {revenueAccounts.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.code} - {account.name}
                        </option>
                      ))}
                    </select>
                    {revenueAccounts.length === 0 && !revenueAccountsLoading && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        No revenue accounts found. The system will auto-configure accounts if
                        needed.
                      </p>
                    )}
                    {revenueAccounts.length > 0 && !values.salesAccount && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        💡 Recommended: <strong>4000 - Sales Revenue</strong> (default for product
                        sales)
                      </p>
                    )}
                  </FormField>

                  <FormField
                    label="Description"
                    htmlFor="salesDescription"
                    className="md:col-span-2"
                  >
                    <textarea
                      id="salesDescription"
                      value={values.salesDescription}
                      onChange={(e) => setValue("salesDescription", e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none"
                      placeholder="Sales description..."
                      disabled={isSubmitting}
                    />
                  </FormField>

                  <FormField label="Tax" htmlFor="salesTax">
                    <select
                      id="salesTax"
                      value={values.salesTax}
                      onChange={(e) => setValue("salesTax", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      disabled={isSubmitting}
                    >
                      <option value="">Select a Tax</option>
                    </select>
                  </FormField>
                </div>
              )}
            </div>
          </FormSection>
        </div>
      </div>
    </section>
  );
}


