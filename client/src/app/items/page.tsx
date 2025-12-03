"use client";

/**
 * Items List Page
 * Main page for viewing and managing items
 */

import GuardedPage from "@/components/auth/GuardedPage";
import ItemsList from "@/features/items/components/ItemsList";

export default function ItemsPage() {
  return (
    <GuardedPage requiredPermissions={["products.view"]}>
      <ItemsList />
    </GuardedPage>
  );
}

