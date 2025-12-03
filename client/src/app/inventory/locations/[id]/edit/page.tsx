/**
 * Edit Location Page
 * Page for editing a location
 */

"use client";

import { use } from "react";
import { DashboardLayout } from "@/components/layout";
import { ModuleHeader } from "@/components/layout";
import LocationForm from "@/features/locations/components/LocationForm";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useLocation } from "@/features/locations/hooks/useLocations";

export default function EditLocationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: location } = useLocation(id);

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Inventory", href: "/inventory" },
    { label: "Locations", href: "/inventory/locations" },
    { label: location?.name || "Edit Location", href: `/inventory/locations/${id}` },
    { label: "Edit" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <ModuleHeader title="Edit Location" breadcrumbs={breadcrumbs} />
        <div className="p-6">
          <LocationForm locationId={id} />
        </div>
      </div>
    </DashboardLayout>
  );
}







