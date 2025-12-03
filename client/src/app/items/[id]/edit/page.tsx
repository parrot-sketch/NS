/**
 * Edit Item Page
 * Page for editing an existing item
 */

"use client";

import { use } from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import ItemForm from "@/features/items/components/ItemForm";
import type { BreadcrumbItem } from "@/components/layout/types";

export default function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Items", href: "/items" },
    { label: "Edit Item" },
  ];

  return (
    <DashboardLayout>
      <ModuleHeader
        title="Edit Item"
        breadcrumbs={breadcrumbs}
      />
      <div className="p-6">
        <div className="mx-auto max-w-4xl">
          <ItemForm
            itemId={id}
            onCancel={() => router.push(`/items/${id}`)}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}

