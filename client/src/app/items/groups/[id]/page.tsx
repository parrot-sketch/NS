/**
 * Item Group Details Page
 * Displays item group information and variants
 */

"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { Edit, Trash2, ArrowLeft } from "lucide-react";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import { useItemGroup } from "@/features/item-groups/hooks/useItemGroup";
import VariantManager from "@/features/item-groups/components/VariantManager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Button from "@/components/ui/Button";
import type { BreadcrumbItem } from "@/components/layout/types";

export default function ItemGroupDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const {
    itemGroup,
    isLoading,
    error,
    deleteItemGroup,
    isDeleting,
    refetch,
  } = useItemGroup({ id, autoFetch: true });

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Items", href: "/items" },
    { label: "Item Groups", href: "/items/groups" },
    { label: itemGroup?.name || "Item Group" },
  ];

  const handleDelete = async () => {
    if (!itemGroup) return;
    if (!confirm(`Delete item group "${itemGroup.name}"? This cannot be undone.`)) {
      return;
    }

    try {
      await deleteItemGroup();
      router.push("/items/groups");
    } catch (err) {
      console.error(err);
      alert("Failed to delete item group. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading item group...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !itemGroup) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-12">
          <div className="text-sm text-error">
            {error?.message || "Item group not found"}
          </div>
          <Button variant="outline" className="mt-4" onClick={() => router.push("/items/groups")}>
            Back to Item Groups
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title={itemGroup.name}
        description="Manage variants, attributes, and shared information."
        breadcrumbs={breadcrumbs}
        actions={[
          {
            label: "Back",
            onClick: () => router.push("/items/groups"),
            variant: "outline",
            icon: <ArrowLeft className="h-4 w-4" />,
          },
          {
            label: "Edit",
            onClick: () => router.push(`/items/groups/${id}/edit`),
            variant: "primary",
            icon: <Edit className="h-4 w-4" />,
          },
          {
            label: "Delete",
            onClick: handleDelete,
            variant: "outline",
            icon: <Trash2 className="h-4 w-4" />,
            disabled: isDeleting,
          },
        ]}
      />

      <div className="space-y-6 p-6">
        <Card>
          <CardHeader>
            <CardTitle>Group Information</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Category</dt>
                <dd className="mt-1 text-sm capitalize text-foreground">
                  {itemGroup.category.replace("_", " ").toLowerCase()}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Manufacturer</dt>
                <dd className="mt-1 text-sm text-foreground">
                  {itemGroup.manufacturer || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Brand</dt>
                <dd className="mt-1 text-sm text-foreground">
                  {itemGroup.brand || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Variants</dt>
                <dd className="mt-1 text-sm text-foreground">
                  {itemGroup.variants.length}
                </dd>
              </div>
              {itemGroup.description && (
                <div className="sm:col-span-2">
                  <dt className="text-sm font-medium text-muted-foreground">Description</dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {itemGroup.description}
                  </dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Variant Attributes</CardTitle>
          </CardHeader>
          <CardContent>
            {itemGroup.attributes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attributes defined.</p>
            ) : (
              <div className="space-y-3">
                {itemGroup.attributes.map((attribute) => (
                  <div key={attribute.name} className="rounded-lg border border-border p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-foreground">
                        {attribute.name}
                      </div>
                      {attribute.required && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                          Required
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {attribute.values.join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <VariantManager itemGroup={itemGroup} onRefresh={refetch} />
      </div>
    </DashboardLayout>
  );
}


















