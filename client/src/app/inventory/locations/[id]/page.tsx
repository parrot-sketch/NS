/**
 * Location Details Page
 * Page for viewing location details
 */

"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { Edit, MapPin, CheckCircle2, XCircle, Settings, AlertCircle } from "lucide-react";
import { DashboardLayout } from "@/components/layout";
import { ModuleHeader } from "@/components/layout";
import { useLocation } from "@/features/locations/hooks/useLocations";
import LocationConfigurationForm from "@/features/locations/components/LocationConfigurationForm";
import { useQuery } from "@tanstack/react-query";
import { locationConfigurationService } from "@/services/locationConfigurationService";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { BreadcrumbItem } from "@/components/layout/types";

const LOCATION_TYPE_LABELS: Record<string, string> = {
  WAREHOUSE: "Warehouse",
  PHARMACY: "Pharmacy",
  CLINIC: "Clinic",
  STORAGE_ROOM: "Storage Room",
  LABORATORY: "Laboratory",
  OPERATING_ROOM: "Operating Room",
  EMERGENCY_ROOM: "Emergency Room",
};

export default function LocationDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: location, isLoading } = useLocation(id);
  const [showConfigurationForm, setShowConfigurationForm] = useState(false);

  // Fetch configuration
  const { data: configuration, isLoading: isLoadingConfig } = useQuery({
    queryKey: ["location-configuration", id],
    queryFn: async () => {
      return await locationConfigurationService.getByLocationId(id);
    },
    enabled: !!id,
    staleTime: 2 * 60 * 1000,
  });

  const hasConfiguration = !!configuration;

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Inventory", href: "/inventory" },
    { label: "Locations", href: "/inventory/locations" },
    { label: location?.name || "Location Details" },
  ];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading location...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (!location) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-destructive">Location not found</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <ModuleHeader
          title={location.name}
          breadcrumbs={breadcrumbs}
          primaryActions={[
            {
              label: hasConfiguration ? "Edit Configuration" : "Configure Location",
              onClick: () => setShowConfigurationForm(true),
              variant: "primary",
              icon: Settings,
            },
            {
              label: "Edit",
              onClick: () => router.push(`/inventory/locations/${location.id}/edit`),
              variant: "outline",
              icon: Edit,
            },
          ]}
        />

        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Basic Information</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Location Name</p>
                <p className="text-base font-medium text-foreground">{location.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Location Code</p>
                <p className="text-base font-medium text-foreground">{location.code}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Type</p>
                <p className="text-base font-medium text-foreground">
                  {LOCATION_TYPE_LABELS[location.type] || location.type}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Status</p>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium",
                    location.isActive
                      ? "bg-success/10 text-success"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {location.isActive ? (
                    <>
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Active
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3 w-3 mr-1" />
                      Inactive
                    </>
                  )}
                </span>
                {location.isDefault && (
                  <span className="ml-2 inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-primary/10 text-primary">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Default
                  </span>
                )}
              </div>
              {location.description && (
                <div className="md:col-span-2">
                  <p className="text-sm text-muted-foreground mb-1">Description</p>
                  <p className="text-base text-foreground">{location.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Address Information */}
          {(location.address || location.city || location.state || location.country) && (
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Address Information
              </h3>
              <div className="space-y-2 text-sm">
                {location.address && (
                  <p className="text-foreground">{location.address}</p>
                )}
                <p className="text-muted-foreground">
                  {[location.city, location.state, location.zipCode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {location.country && (
                  <p className="text-muted-foreground">{location.country}</p>
                )}
              </div>
            </div>
          )}

          {/* Contact Information */}
          {(location.contactPerson || location.phone || location.email) && (
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Contact Information</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {location.contactPerson && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Contact Person</p>
                    <p className="text-base text-foreground">{location.contactPerson}</p>
                  </div>
                )}
                {location.phone && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Phone</p>
                    <p className="text-base text-foreground">{location.phone}</p>
                  </div>
                )}
                {location.email && (
                  <div className="md:col-span-2">
                    <p className="text-sm text-muted-foreground mb-1">Email</p>
                    <p className="text-base text-foreground">{location.email}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Location Configuration */}
          {showConfigurationForm ? (
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Location Configuration
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowConfigurationForm(false)}
                >
                  Cancel
                </Button>
              </div>
              <LocationConfigurationForm
                locationId={id}
                onSuccess={() => {
                  setShowConfigurationForm(false);
                }}
                onCancel={() => setShowConfigurationForm(false)}
              />
            </div>
          ) : (
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Location Configuration
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowConfigurationForm(true)}
                >
                  {hasConfiguration ? "Edit Configuration" : "Create Configuration"}
                </Button>
              </div>
              {isLoadingConfig ? (
                <div className="text-sm text-muted-foreground">Loading configuration...</div>
              ) : hasConfiguration && configuration ? (
                <div className="space-y-4">
                  {/* Inventory Settings Summary */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-foreground">Inventory Settings</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Negative Stock:</span>
                        <span
                          className={cn(
                            "font-medium",
                            configuration.allowNegativeStock ? "text-warning" : "text-success"
                          )}
                        >
                          {configuration.allowNegativeStock ? "Allowed" : "Not Allowed"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Adjustment Approval:</span>
                        <span
                          className={cn(
                            "font-medium",
                            configuration.requireApprovalForAdjustments ? "text-info" : "text-muted-foreground"
                          )}
                        >
                          {configuration.requireApprovalForAdjustments ? "Required" : "Not Required"}
                        </span>
                      </div>
                      {configuration.autoReorderEnabled && (
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Auto Reorder:</span>
                          <span className="font-medium text-success">Enabled</span>
                          {configuration.reorderThreshold !== undefined && (
                            <span className="text-muted-foreground">
                              (Threshold: {configuration.reorderThreshold})
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Environmental Controls Summary */}
                  {(configuration.requiresTemperatureControl ||
                    configuration.requiresHumidityControl) && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-foreground">Environmental Controls</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        {configuration.requiresTemperatureControl && (
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Temperature:</span>
                            <span className="font-medium text-foreground">
                              {configuration.temperatureRangeMin}°C - {configuration.temperatureRangeMax}°C
                            </span>
                          </div>
                        )}
                        {configuration.requiresHumidityControl && (
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Humidity:</span>
                            <span className="font-medium text-foreground">
                              {configuration.humidityRangeMin}% - {configuration.humidityRangeMax}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Access Control Summary */}
                  {configuration.requiresAccessCode && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-foreground">Access Control</h4>
                      <div className="text-sm">
                        <span className="text-muted-foreground">Access Code:</span>
                        <span className="font-medium text-foreground ml-2">
                          {configuration.accessCode ? "Required" : "Not Set"}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Reporting & Analytics Summary */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-foreground">Reporting & Analytics</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Reporting:</span>
                        <span
                          className={cn(
                            "font-medium",
                            configuration.reportingEnabled ? "text-success" : "text-muted-foreground"
                          )}
                        >
                          {configuration.reportingEnabled ? "Enabled" : "Disabled"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Analytics:</span>
                        <span
                          className={cn(
                            "font-medium",
                            configuration.analyticsEnabled ? "text-success" : "text-muted-foreground"
                          )}
                        >
                          {configuration.analyticsEnabled ? "Enabled" : "Disabled"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-warning/5 border-l-4 border-warning rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-warning mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-foreground">No Configuration</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        This location has no configuration. Create one to set inventory rules, environmental
                        controls, and access settings.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-4">
            <Button
              variant="outline"
              onClick={() => router.push("/inventory/locations")}
            >
              Back to Locations
            </Button>
            <Button
              variant="primary"
              onClick={() => router.push(`/inventory/locations/${location.id}/edit`)}
            >
              Edit Location
            </Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}







