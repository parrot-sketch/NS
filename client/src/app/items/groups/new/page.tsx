/**
 * Create Item Group Page
 * Page for creating a new item group
 */

import { DashboardLayout, ModuleHeader } from "@/components/layout";
import ItemGroupForm from "@/features/item-groups/components/ItemGroupForm";
import type { BreadcrumbItem } from "@/components/layout/types";

export default function CreateItemGroupPage() {
  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Items", href: "/items" },
    { label: "Item Groups", href: "/items/groups" },
    { label: "New Item Group" },
  ];

  return (
    <DashboardLayout>
      <ModuleHeader title="New Item Group" breadcrumbs={breadcrumbs} />
      <div className="p-6">
        <div className="mx-auto max-w-4xl">
          <ItemGroupForm />
        </div>
      </div>
    </DashboardLayout>
  );
}


















