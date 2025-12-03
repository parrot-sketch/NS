/**
 * Edit Item Group Page
 * Page for editing an existing item group
 */

"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import ItemGroupForm from "@/features/item-groups/components/ItemGroupForm";
import type { BreadcrumbItem } from "@/components/layout/types";

export default function EditItemGroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Items", href: "/items" },
    { label: "Item Groups", href: "/items/groups" },
    { label: "Edit Item Group" },
  ];

  return (
    <DashboardLayout>
      <ModuleHeader title="Edit Item Group" breadcrumbs={breadcrumbs} />
      <div className="p-6">
        <div className="mx-auto max-w-4xl">
          <ItemGroupForm
            itemGroupId={id}
            onCancel={() => router.push(`/items/groups/${id}`)}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}


















