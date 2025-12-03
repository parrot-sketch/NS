/**
 * LocationsList Component
 * Main component for displaying locations list
 */

"use client";

import { useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, Download, Edit, Trash2, Eye, MapPin, CheckCircle2, Settings } from "lucide-react";
import { useLocations } from "../hooks/useLocations";
import { ModuleHeader } from "@/components/layout";
import DataTable from "@/components/data-display/DataTable";
import { EmptyState } from "@/components/data-display";
import { cn } from "@/lib/utils";
import type { Location, LocationType } from "@/services/locationService";
import type { ColumnDef } from "@/components/data-display/DataTable";
import type { FilterConfig, ActionButton, BreadcrumbItem } from "@/components/layout/types";

const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  WAREHOUSE: "Warehouse",
  PHARMACY: "Pharmacy",
  CLINIC: "Clinic",
  STORAGE_ROOM: "Storage Room",
  LABORATORY: "Laboratory",
  OPERATING_ROOM: "Operating Room",
  EMERGENCY_ROOM: "Emergency Room",
};

/**
 * LocationsList component
 * Displays list of locations with search, filters, and actions
 */
export default function LocationsList() {
  const router = useRouter();
  const {
    locations,
    total,
    page,
    limit,
    totalPages,
    isLoading,
    search,
    setSearch,
    type,
    setType,
    isActive,
    setIsActive,
    isDefault,
    setIsDefault,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    goToPage,
    setLimit,
    deleteLocation,
    refetch,
  } = useLocations({ autoFetch: true });

  // Debug: log locations data
  useEffect(() => {
    console.log("LocationsList - locations:", locations);
    console.log("LocationsList - total:", total);
    console.log("LocationsList - isLoading:", isLoading);
  }, [locations, total, isLoading]);

  // Refetch when component mounts (e.g., after navigating back from create page)
  useEffect(() => {
    // Refetch on mount to ensure fresh data
    refetch();
  }, [refetch]);

  // Filter configurations
  const typeOptions: FilterConfig<LocationType | "ALL"> = {
    label: "Type",
    key: "type",
    value: type || "ALL",
    defaultValue: "ALL",
    options: [
      { label: "All Types", value: "ALL" },
      ...Object.entries(LOCATION_TYPE_LABELS).map(([value, label]) => ({
        label,
        value: value as LocationType,
      })),
    ],
    onChange: (value) => setType(value === "ALL" ? undefined : (value as LocationType)),
    onClear: () => setType(undefined),
  };

  const statusOptions: FilterConfig<boolean | "ALL"> = {
    label: "Status",
    key: "isActive",
    value: isActive === undefined ? "ALL" : isActive,
    defaultValue: "ALL",
    options: [
      { label: "All Status", value: "ALL" },
      { label: "Active", value: true },
      { label: "Inactive", value: false },
    ],
    onChange: (value) => setIsActive(value === "ALL" ? undefined : (value as boolean)),
    onClear: () => setIsActive(undefined),
  };

  // Action buttons
  const actions: ActionButton[] = useMemo(
    () => [
      {
        label: "New Location",
        onClick: () => router.push("/inventory/locations/new"),
        variant: "primary",
        icon: <Plus className="h-4 w-4" />,
      },
      {
        label: "Import",
        onClick: () => console.log("Import locations"),
        variant: "outline",
        icon: <Upload className="h-4 w-4" />,
      },
      {
        label: "Export",
        onClick: () => console.log("Export locations"),
        variant: "outline",
        icon: <Download className="h-4 w-4" />,
      },
    ],
    [router]
  );

  // Breadcrumbs
  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Inventory", href: "/inventory" },
    { label: "Locations" },
  ];

  // Table columns
  const columns: ColumnDef<Location>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Location",
        accessorKey: "name",
        sortable: true,
        cell: (row) => (
          <div>
            <div className="font-medium text-foreground flex items-center gap-2">
              {row.name}
              {row.isDefault && (
                <span title="Default Location">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                </span>
              )}
              {row.hasConfiguration && (
                <span title="Location Configured">
                  <Settings className="h-4 w-4 text-success" />
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-2">
              <span>{row.code}</span>
              {row.hasConfiguration && (
                <span className="text-xs text-success">Configured</span>
              )}
            </div>
          </div>
        ),
      },
      {
        id: "type",
        header: "Type",
        accessorKey: "type",
        sortable: true,
        cell: (row) => (
          <span className="text-sm text-foreground">
            {LOCATION_TYPE_LABELS[row.type]}
          </span>
        ),
      },
      {
        id: "address",
        header: "Address",
        accessorKey: "address",
        sortable: false,
        cell: (row) => (
          <div className="text-sm">
            {row.address && <div className="text-foreground">{row.address}</div>}
            {(row.city || row.state) && (
              <div className="text-xs text-muted-foreground">
                {[row.city, row.state].filter(Boolean).join(", ")}
              </div>
            )}
          </div>
        ),
      },
      {
        id: "contact",
        header: "Contact",
        accessorKey: "contactPerson",
        sortable: false,
        cell: (row) => (
          <div className="text-sm">
            {row.contactPerson && (
              <div className="text-foreground">{row.contactPerson}</div>
            )}
            {row.phone && (
              <div className="text-xs text-muted-foreground">{row.phone}</div>
            )}
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "isActive",
        sortable: true,
        cell: (row) => (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium",
              row.isActive
                ? "bg-success/10 text-success"
                : "bg-muted text-muted-foreground"
            )}
          >
            {row.isActive ? "Active" : "Inactive"}
          </span>
        ),
      },
      {
        id: "configuration",
        header: "Configuration",
        accessorKey: "hasConfiguration",
        sortable: false,
        cell: (row) => (
          <div className="flex items-center gap-2">
            {row.hasConfiguration ? (
              <span className="inline-flex items-center gap-1 text-xs text-success">
                <Settings className="h-3 w-3" />
                <span>Configured</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <span>Not Configured</span>
              </span>
            )}
          </div>
        ),
      },
    ],
    []
  );

  // Row actions
  const getRowActions = (location: Location) => [
    {
      label: "View",
      onClick: () => router.push(`/inventory/locations/${location.id}`),
      icon: <Eye className="h-4 w-4" />,
    },
    {
      label: location.hasConfiguration ? "Edit Configuration" : "Configure",
      onClick: () => router.push(`/inventory/locations/${location.id}#configuration`),
      icon: <Settings className="h-4 w-4" />,
    },
    {
      label: "Edit",
      onClick: () => router.push(`/inventory/locations/${location.id}/edit`),
      icon: <Edit className="h-4 w-4" />,
    },
    {
      label: "Delete",
      onClick: async () => {
        if (
          confirm(
            `Are you sure you want to delete "${location.name}"? This action cannot be undone.`
          )
        ) {
          try {
            await deleteLocation(location.id);
          } catch (error) {
            alert(error instanceof Error ? error.message : "Failed to delete location");
          }
        }
      },
      icon: <Trash2 className="h-4 w-4" />,
      variant: "destructive" as const,
    },
  ];

  // Empty state
  if (!isLoading && locations.length === 0) {
    return (
      <>
        <ModuleHeader
          title="All Locations"
          search={{
            placeholder: "Search locations by name, code, or address",
            value: search,
            onChange: setSearch,
            shortcut: "/",
          }}
          filters={[typeOptions, statusOptions]}
          actions={actions}
          breadcrumbs={breadcrumbs}
        />
        <div className="p-6">
          <EmptyState
            icon={<MapPin className="h-16 w-16 text-muted-foreground" />}
            title="No locations yet"
            description="Add your first location to start managing multi-location inventory."
            primaryAction={{
              label: "New Location",
              onClick: () => router.push("/inventory/locations/new"),
              icon: <Plus className="h-4 w-4" />,
            }}
            secondaryAction={{
              label: "Import Locations",
              onClick: () => console.log("Import locations"),
              icon: <Upload className="h-4 w-4" />,
              variant: "outline",
            }}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <ModuleHeader
        title="All Locations"
        search={{
          placeholder: "Search locations by name, code, or address",
          value: search,
          onChange: setSearch,
          shortcut: "/",
        }}
        filters={[typeOptions, statusOptions]}
        actions={actions}
        breadcrumbs={breadcrumbs}
        stats={[
          {
            label: "Total Locations",
            value: total,
          },
          {
            label: "Active",
            value: locations.filter((l) => l.isActive).length,
          },
          {
            label: "Default",
            value: locations.filter((l) => l.isDefault).length,
          },
        ]}
      />
      <div className="p-6">
        <DataTable
          columns={columns}
          data={locations}
          isLoading={isLoading}
          pagination={{
            page,
            pageSize: limit,
            total,
            totalPages,
            onPageChange: goToPage,
            onPageSizeChange: setLimit,
          }}
          sorting={{
            column: sortBy || "name",
            direction: sortOrder,
            onSort: (col, dir) => {
              setSortBy(col as any);
              setSortOrder(dir);
            },
          }}
          rowActions={getRowActions}
        />
      </div>
    </>
  );
}

