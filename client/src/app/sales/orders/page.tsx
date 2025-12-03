/**
 * Sales Orders List Page
 * Page for displaying all sales orders
 */

"use client";

import { DashboardLayout } from "@/components/layout";
import SalesOrdersList from "@/features/sales/components/SalesOrdersList";

export default function SalesOrdersPage() {
  return (
    <DashboardLayout>
      <SalesOrdersList />
    </DashboardLayout>
  );
}

