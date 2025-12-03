/**
 * VendorForm Component
 * Zoho-inspired vendor creation experience for the Purchases module
 */

"use client";

import { useMemo, useState } from "react";
import { Building2, Inbox, Users, MapPin, FileText, Tag, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { useVendorForm } from "../hooks/useVendorForm";
import type { Salutation } from "../types/vendor";

const SALUTATIONS: Salutation[] = ["Mr.", "Ms.", "Mrs.", "Dr.", "Prof.", "Mx."];
const LANGUAGES = ["English", "Spanish", "French", "German", "Chinese", "Japanese"];
const TAX_RATES = ["Standard VAT (16%)", "Reduced VAT (8%)", "Zero Rated", "Custom"];
const CURRENCIES = ["USD", "EUR", "GBP", "KES", "UGX", "ZAR"];
const PAYMENT_TERMS = ["Due on Receipt", "Net 15", "Net 30", "Net 45", "Net 60"];

interface VendorFormProps {
  vendorId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const tabs = [
  { id: "other", label: "Other Details", icon: Inbox },
  { id: "address", label: "Address", icon: MapPin },
  { id: "contacts", label: "Contact Persons", icon: Users },
  { id: "custom", label: "Custom Fields", icon: FileText },
  { id: "reporting", label: "Reporting Tags", icon: Tag },
  { id: "remarks", label: "Remarks", icon: MessageCircle },
];

export default function VendorForm({ vendorId, onSuccess, onCancel }: VendorFormProps) {
  const {
    values,
    errors,
    isSubmitting,
    generalError,
    setValue,
    setAddressValue,
    addContactPerson,
    updateContactPerson,
    removeContactPerson,
    handleSubmit,
  } = useVendorForm({ vendorId, onSuccess });

  const [activeTab, setActiveTab] = useState(tabs[0].id);
  const isNew = useMemo(() => !vendorId, [vendorId]);

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="rounded-3xl border border-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Purchases</p>
            <h1 className="text-2xl font-semibold text-foreground">
              {isNew ? "Create Vendor" : "Update Vendor"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Capture vendor identity, procurement preferences, and contacts in one flow.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                Cancel
              </Button>
            )}
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isNew ? "Save Vendor" : "Update Vendor"}
            </Button>
          </div>
        </div>

        <div className="grid gap-6 px-6 py-6 lg:grid-cols-[280px,1fr]">
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-5">
            <div className="flex items-center gap-2 text-primary">
              <Building2 className="h-5 w-5" />
              <p className="text-sm font-medium">Primary Contact</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Provide the main point of contact for this vendor.
            </p>
          </div>

          <div className="space-y-4">
            <FormSection title="Identity" description="Who are we working with?">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <FormField label="Salutation">
                  <select
                    value={values.salutation}
                    onChange={(e) => setValue("salutation", e.target.value as Salutation)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                  >
                    {SALUTATIONS.map((salute) => (
                      <option key={salute} value={salute}>
                        {salute}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="First Name">
                  <input
                    type="text"
                    value={values.firstName}
                    onChange={(e) => setValue("firstName", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                    placeholder="Jane"
                  />
                </FormField>
                <FormField label="Last Name">
                  <input
                    type="text"
                    value={values.lastName}
                    onChange={(e) => setValue("lastName", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                    placeholder="Doe"
                  />
                </FormField>
              </div>
            </FormSection>

            <FormSection title="Vendor Profile">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField label="Company Name">
                  <input
                    type="text"
                    value={values.companyName}
                    onChange={(e) => setValue("companyName", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                    placeholder="Acme Supplies Ltd."
                  />
                </FormField>

                <FormField label="Display Name" required error={errors.displayName}>
                  <input
                    type="text"
                    value={values.displayName}
                    onChange={(e) => setValue("displayName", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                      errors.displayName && "border-error"
                    )}
                    disabled={isSubmitting}
                    placeholder="Acme Supplies"
                  />
                </FormField>

                <FormField label="Email Address" required error={errors.email}>
                  <input
                    type="email"
                    value={values.email}
                    onChange={(e) => setValue("email", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                      errors.email && "border-error"
                    )}
                    disabled={isSubmitting}
                    placeholder="procurement@acme.com"
                  />
                </FormField>

                <FormField label="Vendor Language">
                  <select
                    value={values.vendorLanguage}
                    onChange={(e) => setValue("vendorLanguage", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Work Phone">
                  <input
                    type="tel"
                    value={values.workPhone}
                    onChange={(e) => setValue("workPhone", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                    placeholder="+1 555 0100"
                  />
                </FormField>

                <FormField label="Mobile Phone">
                  <input
                    type="tel"
                    value={values.mobilePhone}
                    onChange={(e) => setValue("mobilePhone", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                    placeholder="+1 555 0199"
                  />
                </FormField>
              </div>
            </FormSection>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-medium transition-colors",
                  isActive ? "border-primary/60 bg-primary/10 text-primary" : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === "other" && (
            <FormSection title="Other Details" description="Tax and finance preferences.">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField label="Tax Rate">
                  <select
                    value={values.taxRate}
                    onChange={(e) => setValue("taxRate", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                  >
                    <option value="">Select a Tax</option>
                    {TAX_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Company ID">
                  <input
                    type="text"
                    value={values.companyId}
                    onChange={(e) => setValue("companyId", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                    placeholder="Optional"
                  />
                </FormField>

                <FormField label="Currency" error={errors.currency}>
                  <select
                    value={values.currency}
                    onChange={(e) => setValue("currency", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                      errors.currency && "border-error"
                    )}
                    disabled={isSubmitting}
                  >
                    {CURRENCIES.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Payment Terms" error={errors.paymentTerms}>
                  <select
                    value={values.paymentTerms}
                    onChange={(e) => setValue("paymentTerms", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                      errors.paymentTerms && "border-error"
                    )}
                    disabled={isSubmitting}
                  >
                    {PAYMENT_TERMS.map((term) => (
                      <option key={term} value={term}>
                        {term}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="md:col-span-2 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm">
                  <input
                    id="enablePortal"
                    type="checkbox"
                    checked={values.enablePortal}
                    onChange={(e) => setValue("enablePortal", e.target.checked)}
                    disabled={isSubmitting}
                    className="h-4 w-4 rounded border-border text-primary"
                  />
                  <div>
                    <label htmlFor="enablePortal" className="font-medium">
                      Enable portal access for this vendor
                    </label>
                    <p className="text-xs text-muted-foreground">
                      Allow vendors to view POs, bills, and payments in their portal.
                    </p>
                  </div>
                </div>
              </div>
            </FormSection>
          )}

          {activeTab === "address" && (
            <FormSection title="Address" description="Billing and shipping locations.">
              <div className="grid gap-6 md:grid-cols-2">
                {(["billingAddress", "shippingAddress"] as const).map((type) => (
                  <div key={type} className="space-y-4 rounded-2xl border border-border bg-background/60 p-4">
                    <p className="text-sm font-semibold text-foreground">
                      {type === "billingAddress" ? "Billing Address" : "Shipping Address"}
                    </p>
                    <FormField label="Attention">
                      <input
                        type="text"
                        value={values[type].attention}
                        onChange={(e) => setAddressValue(type, "attention", e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                        disabled={isSubmitting}
                      />
                    </FormField>
                    <FormField label="Country/Region">
                      <input
                        type="text"
                        value={values[type].country}
                        onChange={(e) => setAddressValue(type, "country", e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                        disabled={isSubmitting}
                      />
                    </FormField>
                    <FormField label="Address">
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={values[type].addressLine1}
                          onChange={(e) => setAddressValue(type, "addressLine1", e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                          placeholder="Street 1"
                          disabled={isSubmitting}
                        />
                        <input
                          type="text"
                          value={values[type].addressLine2}
                          onChange={(e) => setAddressValue(type, "addressLine2", e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                          placeholder="Street 2"
                          disabled={isSubmitting}
                        />
                      </div>
                    </FormField>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <FormField label="City">
                        <input
                          type="text"
                          value={values[type].city}
                          onChange={(e) => setAddressValue(type, "city", e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                          disabled={isSubmitting}
                        />
                      </FormField>
                      <FormField label="State">
                        <input
                          type="text"
                          value={values[type].state}
                          onChange={(e) => setAddressValue(type, "state", e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                          disabled={isSubmitting}
                        />
                      </FormField>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <FormField label="ZIP Code">
                        <input
                          type="text"
                          value={values[type].zipCode}
                          onChange={(e) => setAddressValue(type, "zipCode", e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                          disabled={isSubmitting}
                        />
                      </FormField>
                      <FormField label="Phone">
                        <input
                          type="tel"
                          value={values[type].phone}
                          onChange={(e) => setAddressValue(type, "phone", e.target.value)}
                          className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                          disabled={isSubmitting}
                        />
                      </FormField>
                    </div>
                    <FormField label="Fax Number">
                      <input
                        type="text"
                        value={values[type].fax}
                        onChange={(e) => setAddressValue(type, "fax", e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
                        disabled={isSubmitting}
                      />
                    </FormField>
                  </div>
                ))}
              </div>
            </FormSection>
          )}

          {activeTab === "contacts" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Contact Persons</h3>
                  <p className="text-sm text-muted-foreground">
                    Add additional contacts for this vendor.
                  </p>
                </div>
                <Button type="button" variant="secondary" onClick={addContactPerson}>
                  + Add Contact Person
                </Button>
              </div>
              {values.contactPersons.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  No contact persons added yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {values.contactPersons.map((person, index) => (
                    <div key={index} className="rounded-2xl border border-border bg-background/60 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                        <p className="text-sm font-semibold text-foreground">
                          Contact {index + 1}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeContactPerson(index)}
                          className="text-xs text-error hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                        <FormField label="Salutation">
                          <select
                            value={person.salutation}
                            onChange={(e) =>
                              updateContactPerson(index, "salutation", e.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            disabled={isSubmitting}
                          >
                            {SALUTATIONS.map((salute) => (
                              <option key={salute} value={salute}>
                                {salute}
                              </option>
                            ))}
                          </select>
                        </FormField>
                        <FormField label="First Name">
                          <input
                            type="text"
                            value={person.firstName}
                            onChange={(e) =>
                              updateContactPerson(index, "firstName", e.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            disabled={isSubmitting}
                          />
                        </FormField>
                        <FormField label="Last Name">
                          <input
                            type="text"
                            value={person.lastName}
                            onChange={(e) =>
                              updateContactPerson(index, "lastName", e.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            disabled={isSubmitting}
                          />
                        </FormField>
                        <FormField label="Email Address" className="md:col-span-2">
                          <input
                            type="email"
                            value={person.email}
                            onChange={(e) =>
                              updateContactPerson(index, "email", e.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            disabled={isSubmitting}
                          />
                        </FormField>
                        <FormField label="Work Phone">
                          <input
                            type="tel"
                            value={person.workPhone}
                            onChange={(e) =>
                              updateContactPerson(index, "workPhone", e.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            disabled={isSubmitting}
                          />
                        </FormField>
                        <FormField label="Mobile">
                          <input
                            type="tel"
                            value={person.mobile}
                            onChange={(e) =>
                              updateContactPerson(index, "mobile", e.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            disabled={isSubmitting}
                          />
                        </FormField>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "custom" && (
            <FormSection title="Custom Fields" description="Extend vendor data for your workflows.">
              <div className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                No custom fields configured yet. Add them from <strong>Settings → Preferences → Vendors</strong>.
              </div>
            </FormSection>
          )}

          {activeTab === "reporting" && (
            <FormSection title="Reporting Tags" description="Tag vendors for filtered reports.">
              <div className="space-y-4">
                <input
                  type="text"
                  value={values.reportingTags.join(", ")}
                  onChange={(e) =>
                    setValue(
                      "reportingTags",
                      e.target.value
                        .split(",")
                        .map((tag) => tag.trim())
                        .filter(Boolean)
                    )
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                  placeholder="Enter tags separated by commas"
                />
                <p className="text-xs text-muted-foreground">
                  Example: <code>critical</code>, <code>preferred</code>, <code>international</code>
                </p>
              </div>
            </FormSection>
          )}

          {activeTab === "remarks" && (
            <FormSection title="Remarks" description="Capture any special notes.">
              <textarea
                value={values.remarks}
                onChange={(e) => setValue("remarks", e.target.value)}
                rows={5}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                disabled={isSubmitting}
                placeholder="Internal notes about this vendor..."
              />
            </FormSection>
          )}
        </div>
      </div>

      {generalError && (
        <div className="rounded-2xl border border-error bg-error/10 p-4 text-sm text-error">
          {generalError}
        </div>
      )}
    </form>
  );
}


















