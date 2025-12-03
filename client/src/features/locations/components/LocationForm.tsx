/**
 * Location Form Component
 * Form for creating/editing locations
 */

"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Info } from "lucide-react";
import {
  locationService,
  type CreateLocationData,
  type LocationType,
} from "@/services/locationService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useLocation } from "../hooks/useLocations";

export interface LocationFormProps {
  locationId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const LOCATION_TYPES: Array<{ value: LocationType; label: string }> = [
  { value: "WAREHOUSE", label: "Warehouse" },
  { value: "PHARMACY", label: "Pharmacy" },
  { value: "CLINIC", label: "Clinic" },
  { value: "STORAGE_ROOM", label: "Storage Room" },
  { value: "LABORATORY", label: "Laboratory" },
  { value: "OPERATING_ROOM", label: "Operating Room" },
  { value: "EMERGENCY_ROOM", label: "Emergency Room" },
];

export default function LocationForm({ locationId, onSuccess, onCancel }: LocationFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Form state
  const [formData, setFormData] = useState<CreateLocationData>({
    name: "",
    code: "",
    type: "WAREHOUSE",
    description: "",
    address: "",
    city: "",
    state: "",
    country: "",
    zipCode: "",
    contactPerson: "",
    phone: "",
    email: "",
    isActive: true,
    isDefault: false,
  });

  // Load location data if editing
  const { data: location, isLoading: isLoadingLocation } = useLocation(locationId);

  useEffect(() => {
    if (location) {
      setFormData({
        name: location.name,
        code: location.code,
        type: location.type,
        description: location.description || "",
        address: location.address || "",
        city: location.city || "",
        state: location.state || "",
        country: location.country || "",
        zipCode: location.zipCode || "",
        contactPerson: location.contactPerson || "",
        phone: location.phone || "",
        email: location.email || "",
        isActive: location.isActive,
        isDefault: location.isDefault,
      });
    }
  }, [location]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: CreateLocationData) => {
      const response = await locationService.create(data);
      return response.data;
    },
    onSuccess: async (data) => {
      // Invalidate all location queries to refresh the list
      // Use exact: false to match all queries starting with ["locations"]
      await queryClient.invalidateQueries({ 
        queryKey: ["locations"],
        exact: false,
        refetchType: "active"
      });
      await queryClient.invalidateQueries({ 
        queryKey: ["locations", "onboarding-check"],
        exact: false
      });
      
      // Force refetch to ensure list updates immediately
      await queryClient.refetchQueries({ 
        queryKey: ["locations"],
        exact: false
      });
      
      if (onSuccess) {
        onSuccess();
      } else if (returnTo) {
        router.push(returnTo);
      } else {
        router.push("/inventory/locations");
      }
    },
    onError: (error: any) => {
      const errorResponse = error?.response?.data;
      if (errorResponse?.message) {
        if (Array.isArray(errorResponse.message)) {
          const validationErrors: Record<string, string> = {};
          errorResponse.message.forEach((err: any) => {
            if (err.property) {
              validationErrors[err.property] = err.constraints
                ? (Object.values(err.constraints)[0] as string)
                : "Invalid value";
            }
          });
          setErrors(validationErrors);
        } else {
          setErrors({ general: errorResponse.message });
        }
      } else {
        setErrors({ general: error?.message || "Failed to create location" });
      }
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CreateLocationData> }) => {
      const response = await locationService.update(id, data);
      return response.data;
    },
    onSuccess: (data) => {
      // Invalidate all location queries to refresh the list
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      queryClient.invalidateQueries({ queryKey: ["locations", "onboarding-check"] });
      
      if (onSuccess) {
        onSuccess();
      } else if (returnTo) {
        router.push(returnTo);
      } else {
        router.push("/inventory/locations");
      }
    },
    onError: (error: any) => {
      const errorResponse = error?.response?.data;
      if (errorResponse?.message) {
        if (Array.isArray(errorResponse.message)) {
          const validationErrors: Record<string, string> = {};
          errorResponse.message.forEach((err: any) => {
            if (err.property) {
              validationErrors[err.property] = err.constraints
                ? (Object.values(err.constraints)[0] as string)
                : "Invalid value";
            }
          });
          setErrors(validationErrors);
        } else {
          setErrors({ general: errorResponse.message });
        }
      } else {
        setErrors({ general: error?.message || "Failed to update location" });
      }
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingLocation;

  const handleChange = useCallback((field: keyof CreateLocationData, value: any) => {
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

    if (!formData.name.trim()) {
      newErrors.name = "Location name is required";
    }

    if (!formData.code.trim()) {
      newErrors.code = "Location code is required";
    }

    if (!formData.type) {
      newErrors.type = "Location type is required";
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

      // Clean up form data
      const cleanedData: CreateLocationData = {
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        type: formData.type,
        ...(formData.description?.trim() && { description: formData.description.trim() }),
        ...(formData.address?.trim() && { address: formData.address.trim() }),
        ...(formData.city?.trim() && { city: formData.city.trim() }),
        ...(formData.state?.trim() && { state: formData.state.trim() }),
        ...(formData.country?.trim() && { country: formData.country.trim() }),
        ...(formData.zipCode?.trim() && { zipCode: formData.zipCode.trim() }),
        ...(formData.contactPerson?.trim() && { contactPerson: formData.contactPerson.trim() }),
        ...(formData.phone?.trim() && { phone: formData.phone.trim() }),
        ...(formData.email?.trim() && { email: formData.email.trim() }),
        isActive: formData.isActive ?? true,
        isDefault: formData.isDefault ?? false,
      };

      if (locationId) {
        await updateMutation.mutateAsync({ id: locationId, data: cleanedData });
      } else {
        await createMutation.mutateAsync(cleanedData);
      }
    },
    [formData, locationId, validate, createMutation, updateMutation]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">Loading location...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Header */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-primary opacity-30 rounded-lg blur-xl"></div>
        <div className="relative flex items-center justify-between border-b-2 border-primary/20 pb-4 bg-card/50 backdrop-blur-sm rounded-lg p-6">
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-1">
              {locationId ? "Edit Location" : "New Location"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {locationId
                ? "Update location information"
                : "Add a new location to manage multi-location inventory"}
            </p>
          </div>
        </div>
      </div>

      {/* General Error */}
      {errors.general && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-sm text-destructive">{errors.general}</p>
        </div>
      )}

      {/* Basic Information */}
      <FormSection title="Basic Information">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Location Name *" htmlFor="name" error={errors.name}>
            <input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                errors.name && "border-destructive"
              )}
              placeholder="e.g., Main Warehouse"
              disabled={isSubmitting}
              required
            />
          </FormField>

          <FormField label="Location Code *" htmlFor="code" error={errors.code}>
            <input
              id="code"
              type="text"
              value={formData.code}
              onChange={(e) => handleChange("code", e.target.value.toUpperCase())}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                errors.code && "border-destructive"
              )}
              placeholder="e.g., WH-001"
              disabled={isSubmitting}
              required
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Unique code to identify this location
            </p>
          </FormField>

          <FormField label="Location Type *" htmlFor="type" error={errors.type}>
            <select
              id="type"
              value={formData.type}
              onChange={(e) => handleChange("type", e.target.value as LocationType)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                errors.type && "border-destructive"
              )}
              disabled={isSubmitting}
              required
            >
              {LOCATION_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Description" htmlFor="description">
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Additional information about this location"
              rows={3}
              disabled={isSubmitting}
            />
          </FormField>
        </div>
      </FormSection>

      {/* Address Information */}
      <FormSection title="Address Information">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Street Address" htmlFor="address" className="md:col-span-2">
            <input
              id="address"
              type="text"
              value={formData.address}
              onChange={(e) => handleChange("address", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="123 Main Street"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="City" htmlFor="city">
            <input
              id="city"
              type="text"
              value={formData.city}
              onChange={(e) => handleChange("city", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="City"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="State/Province" htmlFor="state">
            <input
              id="state"
              type="text"
              value={formData.state}
              onChange={(e) => handleChange("state", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="State or Province"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Country" htmlFor="country">
            <input
              id="country"
              type="text"
              value={formData.country}
              onChange={(e) => handleChange("country", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Country"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="ZIP/Postal Code" htmlFor="zipCode">
            <input
              id="zipCode"
              type="text"
              value={formData.zipCode}
              onChange={(e) => handleChange("zipCode", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="12345"
              disabled={isSubmitting}
            />
          </FormField>
        </div>
      </FormSection>

      {/* Contact Information */}
      <FormSection title="Contact Information">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Contact Person" htmlFor="contactPerson">
            <input
              id="contactPerson"
              type="text"
              value={formData.contactPerson}
              onChange={(e) => handleChange("contactPerson", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="John Doe"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Phone" htmlFor="phone">
            <input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="+1 (555) 123-4567"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Email" htmlFor="email" className="md:col-span-2">
            <input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="location@example.com"
              disabled={isSubmitting}
            />
          </FormField>
        </div>
      </FormSection>

      {/* Settings */}
      <FormSection title="Settings">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              id="isActive"
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => handleChange("isActive", e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary focus:ring-2 focus:ring-primary"
              disabled={isSubmitting}
            />
            <label htmlFor="isActive" className="text-sm font-medium text-foreground">
              Active Location
            </label>
            <p className="text-xs text-muted-foreground">
              Inactive locations cannot receive new inventory
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="isDefault"
              type="checkbox"
              checked={formData.isDefault}
              onChange={(e) => handleChange("isDefault", e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary focus:ring-2 focus:ring-primary"
              disabled={isSubmitting}
            />
            <label htmlFor="isDefault" className="text-sm font-medium text-foreground">
              Default Location
            </label>
            <p className="text-xs text-muted-foreground">
              New products will be assigned to this location by default
            </p>
          </div>

          {formData.isDefault && (
            <div className="bg-info/10 border border-info/20 rounded-lg p-4 flex items-start gap-3">
              <Info className="h-5 w-5 text-info mt-0.5 shrink-0" />
              <div className="text-sm text-foreground">
                <p className="font-medium mb-1">Default Location</p>
                <p className="text-muted-foreground">
                  Setting this as the default location will unset any other default location. This
                  location will be used for new products and transactions when no location is
                  specified.
                </p>
              </div>
            </div>
          )}
        </div>
      </FormSection>

      {/* Actions */}
      <div className="flex items-center justify-end gap-4 border-t border-border pt-6">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting
            ? locationId
              ? "Updating..."
              : "Creating..."
            : locationId
              ? "Update Location"
              : "Create Location"}
        </Button>
      </div>
    </form>
  );
}

