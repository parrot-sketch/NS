/**
 * Customer Form Component
 * Comprehensive form for creating/editing customers
 * Matches Zoho Inventory customer form structure
 */

"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Info, Upload, Plus } from "lucide-react";
import { customerService, type CreateCustomerData } from "@/services/customerService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface CustomerFormProps {
  customerId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const SALUTATIONS = ["Mr", "Mrs", "Ms", "Dr", "Prof", "Miss"];
const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "it", label: "Italian" },
  { value: "pt", label: "Portuguese" },
  { value: "zh", label: "Chinese" },
  { value: "ja", label: "Japanese" },
];

const PAYMENT_TERMS = [
  "Due on Receipt",
  "Net 15",
  "Net 30",
  "Net 45",
  "Net 60",
  "Due on Delivery",
  "2/10 Net 30",
  "1/15 Net 30",
];

const CURRENCIES = [
  { value: "USD", label: "USD - US Dollar" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "GBP", label: "GBP - British Pound" },
  { value: "ARS", label: "ARS - Argentine Peso" },
  { value: "BRL", label: "BRL - Brazilian Real" },
  { value: "CAD", label: "CAD - Canadian Dollar" },
  { value: "CNY", label: "CNY - Chinese Yuan" },
  { value: "INR", label: "INR - Indian Rupee" },
  { value: "JPY", label: "JPY - Japanese Yen" },
  { value: "MXN", label: "MXN - Mexican Peso" },
];

type TabType = "otherDetails" | "address" | "contactPersons" | "customFields" | "reportingTags" | "remarks";

export default function CustomerForm({ customerId, onSuccess, onCancel }: CustomerFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");

  const [activeTab, setActiveTab] = useState<TabType>("otherDetails");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Form state
  const [formData, setFormData] = useState<CreateCustomerData>({
    displayName: "",
    salutation: "",
    firstName: "",
    lastName: "",
    companyName: "",
    companyId: "",
    email: "",
    workPhone: "",
    mobilePhone: "",
    currency: "USD",
    paymentTerms: "Due on Receipt",
    taxRateId: "",
    language: "en",
    portalEnabled: false,
    notes: "",
  });

  // Load customer data if editing
  const { data: customer, isLoading: isLoadingCustomer } = useQuery({
    queryKey: ["customers", customerId],
    queryFn: async () => {
      if (!customerId) return null;
      return await customerService.getCustomerById(customerId);
    },
    enabled: !!customerId,
    staleTime: 5 * 60 * 1000,
  });

  // Update form when customer loads
  useEffect(() => {
    if (customer) {
      setFormData({
        displayName: customer.displayName || "",
        salutation: customer.salutation || "",
        firstName: customer.firstName || "",
        lastName: customer.lastName || "",
        companyName: customer.companyName || "",
        companyId: customer.companyId || "",
        email: customer.email || "",
        workPhone: customer.workPhone || "",
        mobilePhone: customer.mobilePhone || "",
        currency: customer.currency || "USD",
        paymentTerms: customer.paymentTerms || "Due on Receipt",
        taxRateId: customer.taxRateId || "",
        language: customer.language || "en",
        portalEnabled: customer.portalEnabled || false,
        notes: customer.notes || "",
      });
    }
  }, [customer]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateCustomerData) => customerService.createCustomer(data),
    onSuccess: (customer) => {
      if (customer && customer.id) {
        queryClient.invalidateQueries({ queryKey: ["customers"] });
        queryClient.setQueryData(["customers", customer.id], customer);
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/sales/customers/${customer.id}`);
        }
      } else {
        console.error("Invalid response structure:", customer);
        setErrors({ general: "Failed to create customer: Invalid response" });
      }
    },
    onError: (error: any) => {
      console.error("Create customer error:", error);
      const errorResponse = error?.response?.data;
      
      if (errorResponse?.message) {
        if (Array.isArray(errorResponse.message)) {
          const validationErrors: Record<string, string> = {};
          errorResponse.message.forEach((err: any) => {
            if (err.property) {
              validationErrors[err.property] = err.constraints 
                ? Object.values(err.constraints)[0] as string
                : "Invalid value";
            }
          });
          setErrors(validationErrors);
        } else {
          setErrors({ general: errorResponse.message });
        }
      } else {
        setErrors({ general: error?.message || "Failed to create customer" });
      }
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: Partial<CreateCustomerData>) => {
      if (!customerId) throw new Error("Customer ID is required for update");
      return customerService.updateCustomer(customerId, data);
    },
    onSuccess: (customer) => {
      if (customer && customer.id) {
        queryClient.setQueryData(["customers", customerId], customer);
        queryClient.invalidateQueries({ queryKey: ["customers"] });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/sales/customers/${customerId}`);
        }
      } else {
        console.error("Invalid response structure:", customer);
        setErrors({ general: "Failed to update customer: Invalid response" });
      }
    },
    onError: (error: any) => {
      console.error("Update customer error:", error);
      const errorResponse = error?.response?.data;
      
      if (errorResponse?.message) {
        if (Array.isArray(errorResponse.message)) {
          const validationErrors: Record<string, string> = {};
          errorResponse.message.forEach((err: any) => {
            if (err.property) {
              validationErrors[err.property] = err.constraints 
                ? Object.values(err.constraints)[0] as string
                : "Invalid value";
            }
          });
          setErrors(validationErrors);
        } else {
          setErrors({ general: errorResponse.message });
        }
      } else {
        setErrors({ general: error?.message || "Failed to update customer" });
      }
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingCustomer;

  const handleChange = useCallback((field: keyof CreateCustomerData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  }, [errors]);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.displayName.trim()) {
      newErrors.displayName = "Display Name is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      if (!validate()) {
        return;
      }

      setErrors({});

      // Clean up form data - remove empty strings for optional fields
      const cleanedData: CreateCustomerData = {
        displayName: formData.displayName.trim(),
        ...(formData.salutation?.trim() && { salutation: formData.salutation.trim() }),
        ...(formData.firstName?.trim() && { firstName: formData.firstName.trim() }),
        ...(formData.lastName?.trim() && { lastName: formData.lastName.trim() }),
        ...(formData.companyName?.trim() && { companyName: formData.companyName.trim() }),
        ...(formData.companyId?.trim() && { companyId: formData.companyId.trim() }),
        ...(formData.email?.trim() && { email: formData.email.trim() }),
        ...(formData.workPhone?.trim() && { workPhone: formData.workPhone.trim() }),
        ...(formData.mobilePhone?.trim() && { mobilePhone: formData.mobilePhone.trim() }),
        ...(formData.currency && { currency: formData.currency }),
        ...(formData.paymentTerms && { paymentTerms: formData.paymentTerms }),
        ...(formData.taxRateId?.trim() && { taxRateId: formData.taxRateId.trim() }),
        ...(formData.language && { language: formData.language }),
        ...(formData.portalEnabled !== undefined && { portalEnabled: formData.portalEnabled }),
        ...(formData.status && { status: formData.status }),
        ...(formData.notes?.trim() && { notes: formData.notes.trim() }),
      };

      if (customerId) {
        await updateMutation.mutateAsync(cleanedData);
      } else {
        await createMutation.mutateAsync(cleanedData);
      }
    },
    [formData, customerId, validate, createMutation, updateMutation]
  );

  const tabs: Array<{ id: TabType; label: string }> = [
    { id: "otherDetails", label: "Other Details" },
    { id: "address", label: "Address" },
    { id: "contactPersons", label: "Contact Persons" },
    { id: "customFields", label: "Custom Fields" },
    { id: "reportingTags", label: "Reporting Tags" },
    { id: "remarks", label: "Remarks" },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">Loading customer...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Header with brand color accent */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-primary opacity-30 rounded-lg blur-xl"></div>
        <div className="relative flex items-center justify-between border-b-2 border-primary/20 pb-4 bg-card/50 backdrop-blur-sm rounded-lg p-6">
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-1">
              {customerId ? "Edit Customer" : "New Customer"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {customerId ? "Update customer information" : "Add a new customer to your system"}
            </p>
          </div>
          {step === "customers" && (
            <div className="bg-primary/10 border-l-4 border-primary rounded-lg p-4 shadow-sm">
              <p className="text-sm text-foreground">
                <strong className="text-primary">Great!</strong> You're setting up your sales module. Add your first customer to get started.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Customer Type */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-primary/60 via-primary/40 to-transparent rounded-full"></div>
        <div className="bg-gradient-primary/30 border border-primary/10 rounded-lg p-6">
          <FormSection title="Customer Type" className="border-none p-0">
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="customerType"
                  value="business"
                  defaultChecked
                  className="h-4 w-4 text-primary"
                />
                <span className="text-sm text-foreground">Business</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="customerType"
                  value="individual"
                  className="h-4 w-4 text-primary"
                />
                <span className="text-sm text-foreground">Individual</span>
              </label>
            </div>
          </FormSection>
        </div>
      </div>

      {/* Primary Contact Section */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-primary/60 via-primary/40 to-transparent rounded-full"></div>
        <div className="bg-gradient-primary/30 border border-primary/10 rounded-lg p-6">
          <FormSection title="Primary Contact" className="border-none p-0">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <FormField label="Salutation" htmlFor="salutation">
                <select
                  id="salutation"
                  value={formData.salutation}
                  onChange={(e) => handleChange("salutation", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                >
                  <option value="">Select</option>
                  {SALUTATIONS.map((sal) => (
                    <option key={sal} value={sal}>
                      {sal}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="First Name" htmlFor="firstName">
                <input
                  id="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleChange("firstName", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Last Name" htmlFor="lastName">
                <input
                  id="lastName"
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleChange("lastName", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          </FormSection>
        </div>
      </div>

      {/* Company Information */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-accent/60 via-accent/40 to-transparent rounded-full"></div>
        <div className="bg-gradient-accent/20 border border-accent/10 rounded-lg p-6">
          <FormSection title="Company Information" className="border-none p-0">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Company Name" htmlFor="companyName">
                <input
                  id="companyName"
                  type="text"
                  value={formData.companyName}
                  onChange={(e) => handleChange("companyName", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField
                label="Display Name"
                required
                error={errors.displayName}
                htmlFor="displayName"
                hint="Select or type to add"
              >
                <div className="relative">
                  <input
                    id="displayName"
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => handleChange("displayName", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                      errors.displayName && "border-error"
                    )}
                    placeholder="Select or type to add"
                    disabled={isSubmitting}
                  />
                  <Info className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
              </FormField>
            </div>
          </FormSection>
        </div>
      </div>

      {/* Contact Information */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-info/60 via-info/40 to-transparent rounded-full"></div>
        <div className="bg-gradient-to-br from-info/10 to-transparent border border-info/10 rounded-lg p-6">
          <FormSection title="Contact Information" className="border-none p-0">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Email Address" htmlFor="email">
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="customer@example.com"
                    disabled={isSubmitting}
                  />
                  <Info className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
              </FormField>

              <FormField label="Phone" htmlFor="phone">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Work Phone</label>
                    <input
                      type="tel"
                      value={formData.workPhone || ""}
                      onChange={(e) => handleChange("workPhone", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Work phone"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Mobile</label>
                    <input
                      type="tel"
                      value={formData.mobilePhone || ""}
                      onChange={(e) => handleChange("mobilePhone", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Mobile phone"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
                <Info className="mt-1 h-4 w-4 text-muted-foreground" />
              </FormField>

              <FormField label="Customer Language" htmlFor="language">
                <select
                  id="language"
                  value={formData.language}
                  onChange={(e) => handleChange("language", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
                <Info className="mt-1 h-4 w-4 text-muted-foreground" />
              </FormField>
            </div>
          </FormSection>
        </div>
      </div>

      {/* Tabbed Sections */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-secondary/50 via-secondary/30 to-transparent rounded-full"></div>
        <div className="bg-card border border-secondary/10 rounded-lg p-6 shadow-sm">
          <FormSection title="Additional Details" className="border-none p-0">
            {/* Tabs */}
            <div className="border-b-2 border-primary/10 mb-6">
              <div className="flex gap-1 -mb-px">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "px-4 py-2 text-sm font-medium border-b-2 transition-all duration-200 relative",
                      activeTab === tab.id
                        ? "border-primary text-primary bg-primary/5"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5"
                    )}
                  >
                    {activeTab === tab.id && (
                      <div className="absolute inset-0 bg-gradient-primary opacity-10 rounded-t-lg"></div>
                    )}
                    <span className="relative">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Tab Content */}
            <div className="min-h-[200px]">
              {activeTab === "otherDetails" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FormField label="Tax Rate" htmlFor="taxRateId">
                    <select
                      id="taxRateId"
                      value={formData.taxRateId}
                      onChange={(e) => handleChange("taxRateId", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      disabled={isSubmitting}
                    >
                      <option value="">Select a Tax</option>
                      {/* TODO: Load tax rates from API */}
                    </select>
                    <p className="text-xs text-muted-foreground mt-1">
                      To associate more than one tax, you need to create a tax group in Settings.
                    </p>
                  </FormField>

                  <FormField label="Company ID" htmlFor="companyId">
                    <input
                      id="companyId"
                      type="text"
                      value={formData.companyId}
                      onChange={(e) => handleChange("companyId", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      disabled={isSubmitting}
                    />
                    <Info className="mt-1 h-4 w-4 text-muted-foreground" />
                  </FormField>

                  <FormField label="Currency" htmlFor="currency">
                    <select
                      id="currency"
                      value={formData.currency}
                      onChange={(e) => handleChange("currency", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      disabled={isSubmitting}
                    >
                      {CURRENCIES.map((curr) => (
                        <option key={curr.value} value={curr.value}>
                          {curr.label}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="Payment Terms" htmlFor="paymentTerms">
                    <select
                      id="paymentTerms"
                      value={formData.paymentTerms}
                      onChange={(e) => handleChange("paymentTerms", e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      disabled={isSubmitting}
                    >
                      {PAYMENT_TERMS.map((term) => (
                        <option key={term} value={term}>
                          {term}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <div className="md:col-span-2">
                    <FormField label="Enable Portal?" htmlFor="portalEnabled">
                      <div className="flex items-center gap-2">
                        <input
                          id="portalEnabled"
                          type="checkbox"
                          checked={formData.portalEnabled}
                          onChange={(e) => handleChange("portalEnabled", e.target.checked)}
                          className="h-4 w-4 text-primary rounded border-border"
                          disabled={isSubmitting}
                        />
                        <label htmlFor="portalEnabled" className="text-sm text-foreground">
                          Allow portal access for this customer
                        </label>
                        <Info className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </FormField>
                  </div>

                  <div className="md:col-span-2">
                    <FormField label="Documents" htmlFor="documents">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          // TODO: Implement file upload
                        }}
                        disabled={isSubmitting}
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload File
                      </Button>
                      <p className="text-xs text-muted-foreground mt-2">
                        You can upload a maximum of 10 files, 10MB each
                      </p>
                    </FormField>
                  </div>
                </div>
              )}

              {activeTab === "address" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      Manage multiple addresses for this customer (billing, shipping, etc.)
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // TODO: Implement add address
                        alert("Address management will be implemented in the next phase");
                      }}
                      disabled={isSubmitting}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Address
                    </Button>
                  </div>
                  <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg">
                    <p className="text-sm">No addresses added yet</p>
                    <p className="text-xs mt-1">Address management will be available in the next update</p>
                  </div>
                </div>
              )}

              {activeTab === "contactPersons" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      Manage multiple contact persons for this customer
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // TODO: Implement add contact person
                        alert("Contact persons management will be implemented in the next phase");
                      }}
                      disabled={isSubmitting}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Contact Person
                    </Button>
                  </div>
                  <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg">
                    <p className="text-sm">No contact persons added yet</p>
                    <p className="text-xs mt-1">Contact persons management will be available in the next update</p>
                  </div>
                </div>
              )}

              {activeTab === "customFields" && (
                <div className="text-center py-8 text-muted-foreground">
                  Custom fields coming soon
                </div>
              )}

              {activeTab === "reportingTags" && (
                <div className="text-center py-8 text-muted-foreground">
                  Reporting tags coming soon
                </div>
              )}

              {activeTab === "remarks" && (
                <FormField label="Remarks" htmlFor="notes">
                  <textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => handleChange("notes", e.target.value)}
                    rows={5}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Add any additional notes or remarks about this customer..."
                    disabled={isSubmitting}
                  />
                </FormField>
              )}
            </div>
          </FormSection>
        </div>
      </div>

      {/* Error Message */}
      {errors.general && (
        <div className="bg-error/10 border-l-4 border-error rounded-lg p-4 shadow-sm">
          <p className="text-sm text-error font-medium">{errors.general}</p>
        </div>
      )}

      {/* Actions */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-primary opacity-20 rounded-lg blur-xl"></div>
        <div className="relative flex items-center justify-between border-t-2 border-primary/20 pt-6 bg-card/30 backdrop-blur-sm rounded-lg p-4">
          <div>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                Cancel
              </Button>
            )}
          </div>
          <div className="flex gap-3">
            <Button 
              type="submit" 
              variant="primary" 
              disabled={isSubmitting || !!errors.displayName}
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-glow-primary/50 transition-all duration-200 min-w-[140px]"
            >
              {isSubmitting ? "Saving..." : customerId ? "Update Customer" : "Save"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}



