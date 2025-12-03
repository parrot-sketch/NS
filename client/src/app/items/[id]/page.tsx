/**
 * Item Details Page
 * Page for viewing item details
 */

"use client";

import { use, useState, useMemo } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Edit, Trash2, ArrowLeft, Package, Info } from "lucide-react";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import { useItem } from "@/features/items/hooks/useItem";
import Button from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BreadcrumbItem } from "@/components/layout/types";
import { cn } from "@/lib/utils";
import ProductInventoryView from "@/features/items/components/ProductInventoryView";

export default function ItemDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { item, isLoading, error, deleteItem, isDeleting } = useItem({
    id,
    autoFetch: true,
  });

  // Get active tab from URL or default to 'details'
  const activeTab = useMemo(() => {
    const tab = searchParams.get("tab");
    return tab === "inventory" ? "inventory" : "details";
  }, [searchParams]);

  const setActiveTab = (tab: "details" | "inventory") => {
    if (tab === "inventory") {
      router.push(`/items/${id}?tab=inventory`);
    } else {
      router.push(`/items/${id}`);
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Items", href: "/items" },
    { label: item?.name || "Item Details" },
  ];

  const handleDelete = async () => {
    if (!item) return;
    if (
      !confirm(
        `Are you sure you want to delete "${item.name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await deleteItem();
      router.push("/items");
    } catch (err) {
      console.error("Failed to delete item:", err);
      alert("Failed to delete item. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading item...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !item) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-12">
          <div className="text-sm text-error">
            {error?.message || "Item not found"}
          </div>
          <Button
            variant="outline"
            onClick={() => router.push("/items")}
            className="mt-4"
          >
            Back to Items
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title={item.name}
        breadcrumbs={breadcrumbs}
        actions={[
          {
            label: "Back",
            onClick: () => router.push("/items"),
            variant: "outline",
            icon: <ArrowLeft className="h-4 w-4" />,
          },
          {
            label: "Edit",
            onClick: () => router.push(`/items/${id}/edit`),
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
      <div className="p-6">
        {/* Tabs */}
        {item && item.trackInventory !== false && (
          <div className="mb-6 border-b border-border">
            <nav className="flex gap-1 -mb-px" aria-label="Item detail tabs">
              <button
                onClick={() => setActiveTab("details")}
                className={cn(
                  "px-4 py-2 text-sm font-medium border-b-2 transition-colors",
                  activeTab === "details"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-primary/30"
                )}
              >
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Details
                </div>
              </button>
              <button
                onClick={() => setActiveTab("inventory")}
                className={cn(
                  "px-4 py-2 text-sm font-medium border-b-2 transition-colors",
                  activeTab === "inventory"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-primary/30"
                )}
              >
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Inventory
                </div>
              </button>
            </nav>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === "inventory" && item && item.trackInventory !== false ? (
          <div className="mx-auto max-w-6xl">
            <ProductInventoryView productId={id} product={item} />
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    SKU
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">{item.sku}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    Name
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">{item.name}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    Category
                  </dt>
                  <dd className="mt-1 text-sm text-foreground capitalize">
                    {item.category.replace("_", " ").toLowerCase()}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    Unit
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">{item.unit}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    Controlled Substance
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {item.isControlledSubstance ? "Yes" : "No"}
                    {item.deaSchedule && (
                      <span className="ml-2 text-xs uppercase tracking-wide text-muted-foreground">
                        {item.deaSchedule.replace("_", " ")}
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    Sterilization Required
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {item.sterilizationRequired ? "Yes" : "No"}
                  </dd>
                </div>
                {item.description && (
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-medium text-muted-foreground">
                      Description
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {item.description}
                    </dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          {/* Pricing & Inventory */}
          <Card>
            <CardHeader>
              <CardTitle>Pricing & Inventory</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    Unit Price
                  </dt>
                  <dd className="mt-1 text-lg font-semibold text-foreground">
                    ${Number(item.unitPrice).toFixed(2)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    Stock Quantity
                  </dt>
                  <dd className="mt-1 text-lg font-semibold text-foreground">
                    {item.stockQuantity}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">
                    Min Stock Level
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {item.minStockLevel}
                  </dd>
                </div>
                {item.maxStockLevel && (
                  <div>
                    <dt className="text-sm font-medium text-muted-foreground">
                      Max Stock Level
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {item.maxStockLevel}
                    </dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          {/* Additional Information */}
          {(item.manufacturer ||
            item.batchNumber ||
            item.expiryDate ||
            item.status) && (
            <Card>
              <CardHeader>
                <CardTitle>Additional Information</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {item.manufacturer && (
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">
                        Manufacturer
                      </dt>
                      <dd className="mt-1 text-sm text-foreground">
                        {typeof item.manufacturer === 'object' ? item.manufacturer.name : item.manufacturer}
                      </dd>
                    </div>
                  )}
                  {item.batchNumber && (
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">
                        Batch Number
                      </dt>
                      <dd className="mt-1 text-sm text-foreground">
                        {item.batchNumber}
                      </dd>
                    </div>
                  )}
                  {item.expiryDate && (
                    <div>
                      <dt className="text-sm font-medium text-muted-foreground">
                        Expiry Date
                      </dt>
                      <dd className="mt-1 text-sm text-foreground">
                        {new Date(item.expiryDate).toLocaleDateString()}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-sm font-medium text-muted-foreground">
                      Status
                    </dt>
                    <dd className="mt-1">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                          item.status === "ACTIVE"
                            ? "bg-success/10 text-success"
                            : item.status === "INACTIVE"
                            ? "bg-muted text-muted-foreground"
                            : item.status === "DISCONTINUED"
                            ? "bg-warning/10 text-warning"
                            : "bg-error/10 text-error"
                        }`}
                      >
                        {item.status}
                      </span>
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

