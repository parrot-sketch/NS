/**
 * New Location Page
 * Page for creating a new location
 */

"use client";

import { DashboardLayout } from "@/components/layout";
import { ModuleHeader } from "@/components/layout";
import LocationForm from "@/features/locations/components/LocationForm";
import type { BreadcrumbItem } from "@/components/layout/types";

const breadcrumbs: BreadcrumbItem[] = [
  { label: "Inventory", href: "/inventory" },
  { label: "Locations", href: "/inventory/locations" },
  { label: "New Location" },
];

export default function NewLocationPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <ModuleHeader
          title="New Location"
          breadcrumbs={breadcrumbs}
        />
        <div className="p-6">
          <LocationForm />
        </div>
      </div>
    </DashboardLayout>
  );
}







