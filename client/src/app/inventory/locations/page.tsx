/**
 * Locations List Page
 * Page for displaying all locations
 */

"use client";

import { DashboardLayout } from "@/components/layout";
import LocationsList from "@/features/locations/components/LocationsList";

export default function LocationsPage() {
  return (
    <DashboardLayout>
      <LocationsList />
    </DashboardLayout>
  );
}







