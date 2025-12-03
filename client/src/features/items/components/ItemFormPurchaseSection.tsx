"use client";

/**
 * ItemFormPurchaseSection
 * Handles purchasable toggle, cost price, purchase account, description, and tax.
 */

import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import { cn } from "@/lib/utils";
import type { ItemFormValues } from "../types/item";

export interface ItemFormPurchaseSectionProps {
  values: ItemFormValues;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  getFieldError: (field: string) => string | undefined;
  isSubmitting: boolean;
  expenseAccounts: Array<{ id: string; code?: string | null; name: string }>;
  expenseAccountsLoading: boolean;
  registerSectionRef: (id: string) => (node: HTMLElement | null) => void;
}

export function ItemFormPurchaseSection({
  values,
  setValue,
  getFieldError,
  isSubmitting,
  expenseAccounts,
  expenseAccountsLoading,
  registerSectionRef,
}: ItemFormPurchaseSectionProps) {
  return (
    <section
      id="section-purchase"
      ref={registerSectionRef("section-purchase")}
      className="scroll-mt-32"
    >
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-[#e36414] rounded-full"></div>
        <div className="border border-[#e36414]/25 bg-[#e36414]/5 rounded-lg p-6">
          <FormSection
            title="Purchase Information"
            required
            description="Help procurement teams cost, tax, and source this item accurately."
            className="border-none p-0"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <input
                  id="purchasable"
                  type="checkbox"
                  checked={values.purchasable}
                  onChange={(e) => setValue("purchasable", e.target.checked as any)}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-border text-primary"
                />
                <label htmlFor="purchasable" className="text-sm font-medium">
                  Purchasable
                </label>
              </div>

              {values.purchasable && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

                  <FormField
                    label="Purchase Account"
                    htmlFor="purchaseAccount"
                    hint="This account tracks expenses when you purchase this product. Used automatically in purchase transactions."
                  >
                    <select
                      id="purchaseAccount"
                      value={values.purchaseAccount}
                      onChange={(e) => setValue("purchaseAccount", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      disabled={isSubmitting || expenseAccountsLoading}
                    >
                      <option value="">Select a purchase account</option>
                      {expenseAccounts.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.code} - {account.name}
                        </option>
                      ))}
                    </select>
                    {expenseAccounts.length === 0 && !expenseAccountsLoading && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        No expense accounts found. The system will auto-configure accounts if
                        needed.
                      </p>
                    )}
                    {expenseAccounts.length > 0 && !values.purchaseAccount && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        💡 Recommended: <strong>5100 - Purchase Expenses</strong> (default for
                        inventory purchases)
                      </p>
                    )}
                  </FormField>

                  <FormField
                    label="Description"
                    htmlFor="purchaseDescription"
                    className="md:col-span-2"
                  >
                    <textarea
                      id="purchaseDescription"
                      value={values.purchaseDescription}
                      onChange={(e) => setValue("purchaseDescription", e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none"
                      placeholder="Purchase description..."
                      disabled={isSubmitting}
                    />
                  </FormField>

                  <FormField label="Tax" htmlFor="purchaseTax">
                    <select
                      id="purchaseTax"
                      value={values.purchaseTax}
                      onChange={(e) => setValue("purchaseTax", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      disabled={isSubmitting}
                    >
                      <option value="">Select a Tax</option>
                    </select>
                  </FormField>

                  <FormField label="Preferred Vendor" htmlFor="preferredVendor">
                    <input
                      id="preferredVendor"
                      type="text"
                      value={values.preferredVendor}
                      onChange={(e) => setValue("preferredVendor", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      placeholder="Select or Add Vendor"
                      disabled={isSubmitting}
                    />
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


