/**
 * Location Configuration Form Component
 * Form for creating/editing location configuration
 */

"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Info } from "lucide-react";
import {
  locationConfigurationService,
  type LocationConfiguration,
  type CreateLocationConfigurationData,
} from "@/services/locationConfigurationService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface LocationConfigurationFormProps {
  locationId: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function LocationConfigurationForm({
  locationId,
  onSuccess,
  onCancel,
}: LocationConfigurationFormProps) {
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch existing configuration
  const { data: existingConfig, isLoading } = useQuery({
    queryKey: ["location-configuration", locationId],
    queryFn: async () => {
      return await locationConfigurationService.getByLocationId(locationId);
    },
    enabled: !!locationId,
    staleTime: 2 * 60 * 1000,
  });

  const [formData, setFormData] = useState<CreateLocationConfigurationData>({
    locationId,
    allowNegativeStock: false,
    requireApprovalForAdjustments: false,
    autoReorderEnabled: false,
    reorderThreshold: undefined,
    requiresTemperatureControl: false,
    temperatureRangeMin: undefined,
    temperatureRangeMax: undefined,
    requiresHumidityControl: false,
    humidityRangeMin: undefined,
    humidityRangeMax: undefined,
    requiresAccessCode: false,
    accessCode: undefined,
    reportingEnabled: true,
    analyticsEnabled: true,
  });

  // Load existing configuration
  useEffect(() => {
    if (existingConfig) {
      setFormData({
        locationId: existingConfig.locationId,
        allowNegativeStock: existingConfig.allowNegativeStock,
        requireApprovalForAdjustments: existingConfig.requireApprovalForAdjustments,
        autoReorderEnabled: existingConfig.autoReorderEnabled,
        reorderThreshold: existingConfig.reorderThreshold,
        requiresTemperatureControl: existingConfig.requiresTemperatureControl,
        temperatureRangeMin: existingConfig.temperatureRangeMin,
        temperatureRangeMax: existingConfig.temperatureRangeMax,
        requiresHumidityControl: existingConfig.requiresHumidityControl,
        humidityRangeMin: existingConfig.humidityRangeMin,
        humidityRangeMax: existingConfig.humidityRangeMax,
        requiresAccessCode: existingConfig.requiresAccessCode,
        accessCode: existingConfig.accessCode,
        reportingEnabled: existingConfig.reportingEnabled,
        analyticsEnabled: existingConfig.analyticsEnabled,
      });
    }
  }, [existingConfig]);

  const handleChange = (field: keyof CreateLocationConfigurationData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Temperature range validation
    if (formData.requiresTemperatureControl) {
      if (formData.temperatureRangeMin === undefined || formData.temperatureRangeMax === undefined) {
        newErrors.temperatureRange = "Temperature range is required when temperature control is enabled";
      } else if (formData.temperatureRangeMin >= formData.temperatureRangeMax) {
        newErrors.temperatureRange = "Minimum temperature must be less than maximum temperature";
      }
    }

    // Humidity range validation
    if (formData.requiresHumidityControl) {
      if (formData.humidityRangeMin === undefined || formData.humidityRangeMax === undefined) {
        newErrors.humidityRange = "Humidity range is required when humidity control is enabled";
      } else if (formData.humidityRangeMin >= formData.humidityRangeMax) {
        newErrors.humidityRange = "Minimum humidity must be less than maximum humidity";
      } else if (
        formData.humidityRangeMin < 0 ||
        formData.humidityRangeMin > 100 ||
        formData.humidityRangeMax < 0 ||
        formData.humidityRangeMax > 100
      ) {
        newErrors.humidityRange = "Humidity values must be between 0 and 100";
      }
    }

    // Reorder threshold validation
    if (formData.autoReorderEnabled) {
      if (formData.reorderThreshold === undefined || formData.reorderThreshold === null) {
        newErrors.reorderThreshold = "Reorder threshold is required when auto-reorder is enabled";
      } else if (formData.reorderThreshold < 0) {
        newErrors.reorderThreshold = "Reorder threshold must be greater than or equal to 0";
      }
    }

    // Access code validation
    if (formData.requiresAccessCode && !formData.accessCode) {
      newErrors.accessCode = "Access code is required when access code is enabled";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const createMutation = useMutation({
    mutationFn: async (data: CreateLocationConfigurationData) => {
      return await locationConfigurationService.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location-configuration", locationId] });
      queryClient.invalidateQueries({ queryKey: ["locations", locationId] });
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      toast.success("Location configuration created successfully");
      onSuccess?.();
    },
    onError: (error: any) => {
      const errorMessage = error?.response?.data?.message || error?.message || "An error occurred";
      toast.error("Failed to create configuration", {
        description: errorMessage,
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: CreateLocationConfigurationData) => {
      return await locationConfigurationService.update(locationId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location-configuration", locationId] });
      queryClient.invalidateQueries({ queryKey: ["locations", locationId] });
      queryClient.invalidateQueries({ queryKey: ["locations"] });
      toast.success("Location configuration updated successfully");
      onSuccess?.();
    },
    onError: (error: any) => {
      const errorMessage = error?.response?.data?.message || error?.message || "An error occurred";
      toast.error("Failed to update configuration", {
        description: errorMessage,
      });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (existingConfig) {
        await updateMutation.mutateAsync(formData);
      } else {
        await createMutation.mutateAsync(formData);
      }
    } catch (error) {
      // Error handled in mutation
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-sm text-muted-foreground">Loading configuration...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Inventory Settings */}
      <FormSection title="Inventory Settings">
        <div className="space-y-4">
          <FormField
            label="Allow Negative Stock"
            htmlFor="allowNegativeStock"
            error={errors.allowNegativeStock}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="allowNegativeStock"
                checked={formData.allowNegativeStock || false}
                onChange={(e) => handleChange("allowNegativeStock", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                disabled={isSubmitting}
              />
              <label htmlFor="allowNegativeStock" className="text-sm text-foreground cursor-pointer">
                Allow inventory to go below zero for this location
              </label>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              When disabled, stock operations will be blocked if they would result in negative inventory.
            </p>
          </FormField>

          <FormField
            label="Require Approval for Adjustments"
            htmlFor="requireApprovalForAdjustments"
            error={errors.requireApprovalForAdjustments}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="requireApprovalForAdjustments"
                checked={formData.requireApprovalForAdjustments || false}
                onChange={(e) =>
                  handleChange("requireApprovalForAdjustments", e.target.checked)
                }
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                disabled={isSubmitting}
              />
              <label
                htmlFor="requireApprovalForAdjustments"
                className="text-sm text-foreground cursor-pointer"
              >
                Require manager approval for inventory adjustments
              </label>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              When enabled, inventory adjustments will require approval before being applied.
            </p>
          </FormField>

          <FormField
            label="Auto Reorder Enabled"
            htmlFor="autoReorderEnabled"
            error={errors.autoReorderEnabled}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="autoReorderEnabled"
                checked={formData.autoReorderEnabled || false}
                onChange={(e) => handleChange("autoReorderEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                disabled={isSubmitting}
              />
              <label htmlFor="autoReorderEnabled" className="text-sm text-foreground cursor-pointer">
                Enable automatic reorder notifications
              </label>
            </div>
          </FormField>

          {formData.autoReorderEnabled && (
            <FormField
              label="Reorder Threshold"
              htmlFor="reorderThreshold"
              error={errors.reorderThreshold}
            >
              <input
                type="number"
                id="reorderThreshold"
                min="0"
                step="0.01"
                value={formData.reorderThreshold || ""}
                onChange={(e) =>
                  handleChange("reorderThreshold", e.target.value ? parseFloat(e.target.value) : undefined)
                }
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  errors.reorderThreshold && "border-error focus:ring-error/40"
                )}
                placeholder="0.00"
                disabled={isSubmitting}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Minimum stock level that triggers reorder notifications
              </p>
            </FormField>
          )}
        </div>
      </FormSection>

      {/* Environmental Controls */}
      <FormSection title="Environmental Controls">
        <div className="space-y-4">
          <FormField
            label="Require Temperature Control"
            htmlFor="requiresTemperatureControl"
            error={errors.requiresTemperatureControl}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="requiresTemperatureControl"
                checked={formData.requiresTemperatureControl || false}
                onChange={(e) => handleChange("requiresTemperatureControl", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                disabled={isSubmitting}
              />
              <label
                htmlFor="requiresTemperatureControl"
                className="text-sm text-foreground cursor-pointer"
              >
                This location requires temperature monitoring
              </label>
            </div>
          </FormField>

          {formData.requiresTemperatureControl && (
            <div className="grid grid-cols-2 gap-4">
              <FormField
                label="Minimum Temperature (°C)"
                htmlFor="temperatureRangeMin"
                error={errors.temperatureRange}
              >
                <input
                  type="number"
                  id="temperatureRangeMin"
                  step="0.1"
                  value={formData.temperatureRangeMin || ""}
                  onChange={(e) =>
                    handleChange(
                      "temperatureRangeMin",
                      e.target.value ? parseFloat(e.target.value) : undefined
                    )
                  }
                  className={cn(
                    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                    errors.temperatureRange && "border-error focus:ring-error/40"
                  )}
                  placeholder="e.g., 2.0"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField
                label="Maximum Temperature (°C)"
                htmlFor="temperatureRangeMax"
                error={errors.temperatureRange}
              >
                <input
                  type="number"
                  id="temperatureRangeMax"
                  step="0.1"
                  value={formData.temperatureRangeMax || ""}
                  onChange={(e) =>
                    handleChange(
                      "temperatureRangeMax",
                      e.target.value ? parseFloat(e.target.value) : undefined
                    )
                  }
                  className={cn(
                    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                    errors.temperatureRange && "border-error focus:ring-error/40"
                  )}
                  placeholder="e.g., 8.0"
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          )}

          <FormField
            label="Require Humidity Control"
            htmlFor="requiresHumidityControl"
            error={errors.requiresHumidityControl}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="requiresHumidityControl"
                checked={formData.requiresHumidityControl || false}
                onChange={(e) => handleChange("requiresHumidityControl", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                disabled={isSubmitting}
              />
              <label
                htmlFor="requiresHumidityControl"
                className="text-sm text-foreground cursor-pointer"
              >
                This location requires humidity monitoring
              </label>
            </div>
          </FormField>

          {formData.requiresHumidityControl && (
            <div className="grid grid-cols-2 gap-4">
              <FormField
                label="Minimum Humidity (%)"
                htmlFor="humidityRangeMin"
                error={errors.humidityRange}
              >
                <input
                  type="number"
                  id="humidityRangeMin"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.humidityRangeMin || ""}
                  onChange={(e) =>
                    handleChange(
                      "humidityRangeMin",
                      e.target.value ? parseFloat(e.target.value) : undefined
                    )
                  }
                  className={cn(
                    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                    errors.humidityRange && "border-error focus:ring-error/40"
                  )}
                  placeholder="e.g., 30.0"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField
                label="Maximum Humidity (%)"
                htmlFor="humidityRangeMax"
                error={errors.humidityRange}
              >
                <input
                  type="number"
                  id="humidityRangeMax"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.humidityRangeMax || ""}
                  onChange={(e) =>
                    handleChange(
                      "humidityRangeMax",
                      e.target.value ? parseFloat(e.target.value) : undefined
                    )
                  }
                  className={cn(
                    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                    errors.humidityRange && "border-error focus:ring-error/40"
                  )}
                  placeholder="e.g., 70.0"
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          )}
        </div>
      </FormSection>

      {/* Access Control */}
      <FormSection title="Access Control">
        <div className="space-y-4">
          <FormField
            label="Require Access Code"
            htmlFor="requiresAccessCode"
            error={errors.requiresAccessCode}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="requiresAccessCode"
                checked={formData.requiresAccessCode || false}
                onChange={(e) => handleChange("requiresAccessCode", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                disabled={isSubmitting}
              />
              <label htmlFor="requiresAccessCode" className="text-sm text-foreground cursor-pointer">
                Require access code for stock operations
              </label>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              When enabled, users must provide an access code to perform stock operations at this location.
            </p>
          </FormField>

          {formData.requiresAccessCode && (
            <FormField label="Access Code" htmlFor="accessCode" error={errors.accessCode}>
              <input
                type="text"
                id="accessCode"
                value={formData.accessCode || ""}
                onChange={(e) => handleChange("accessCode", e.target.value || undefined)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  errors.accessCode && "border-error focus:ring-error/40"
                )}
                placeholder="Enter access code"
                disabled={isSubmitting}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Code required to access this location for stock operations
              </p>
            </FormField>
          )}
        </div>
      </FormSection>

      {/* Reporting & Analytics */}
      <FormSection title="Reporting & Analytics">
        <div className="space-y-4">
          <FormField
            label="Enable Reporting"
            htmlFor="reportingEnabled"
            error={errors.reportingEnabled}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="reportingEnabled"
                checked={formData.reportingEnabled ?? true}
                onChange={(e) => handleChange("reportingEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                disabled={isSubmitting}
              />
              <label htmlFor="reportingEnabled" className="text-sm text-foreground cursor-pointer">
                Include this location in reports
              </label>
            </div>
          </FormField>

          <FormField
            label="Enable Analytics"
            htmlFor="analyticsEnabled"
            error={errors.analyticsEnabled}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="analyticsEnabled"
                checked={formData.analyticsEnabled ?? true}
                onChange={(e) => handleChange("analyticsEnabled", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                disabled={isSubmitting}
              />
              <label htmlFor="analyticsEnabled" className="text-sm text-foreground cursor-pointer">
                Include this location in analytics
              </label>
            </div>
          </FormField>
        </div>
      </FormSection>

      {/* Info Banner */}
      <div className="bg-info/5 border-l-4 border-info rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-info mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">Configuration Impact</p>
            <p className="text-xs text-muted-foreground">
              These settings will affect all inventory operations for this location, including purchase
              receives, adjustments, and dispatches. Changes take effect immediately.
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting
            ? existingConfig
              ? "Updating..."
              : "Creating..."
            : existingConfig
            ? "Update Configuration"
            : "Create Configuration"}
        </Button>
      </div>
    </form>
  );
}

