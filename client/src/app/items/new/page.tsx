/**
 * Create Item Page
 * Page for creating a new item
 */

"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import ItemForm from "@/features/items/components/ItemForm";
import QuickItemForm from "@/features/items/components/QuickItemForm";
import { useItem } from "@/features/items/hooks/useItem";
import type { BreadcrumbItem } from "@/components/layout/types";
import type { ItemFormValues } from "@/features/items/types/item";

function CreateItemPageContent() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const mode = searchParams.get("mode");
  const duplicateId = searchParams.get("duplicate");

  const { item: duplicateItem, isLoading: isLoadingDuplicate } = useItem({
    id: duplicateId || "",
    autoFetch: !!duplicateId,
  });

  const initialValues: Partial<ItemFormValues> | undefined = useMemo(() => {
    if (!duplicateId || !duplicateItem) return undefined;

    return {
      // Leave SKU empty so the user must provide a unique one
      sku: "",
      name: `${duplicateItem.name} (Copy)`,
      description: duplicateItem.description || "",
      category: duplicateItem.category,
      unit: duplicateItem.unit,
      sellingPrice: String(duplicateItem.unitPrice),
      costPrice: String(duplicateItem.unitPrice),
      status: duplicateItem.status,
      trackInventory: duplicateItem.trackInventory !== false,
      reorderPoint: String(duplicateItem.minStockLevel),
      minStockLevel: String(duplicateItem.minStockLevel),
      // Do not copy stock quantity; start new items at zero by default
    };
  }, [duplicateId, duplicateItem]);

  const isQuickMode = mode === "quick";

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Items", href: "/items" },
    { label: duplicateId ? "Duplicate Item" : isQuickMode ? "Quick Add Item" : "New Item" },
  ];

  const handleSuccess = () => {
    // If coming from setup wizard, return to it
    if (returnTo) {
      window.location.href = returnTo;
    }
  };

  if (duplicateId && isLoadingDuplicate) {
    return (
      <DashboardLayout>
        <div className="p-6">Loading item to duplicate...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title={
          step === "products"
            ? "Add Your First Product"
            : duplicateId
            ? "Duplicate Item"
            : isQuickMode
            ? "Quick Add Item"
            : "New Item"
        }
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-4 sm:p-6">
        <div className="mx-auto max-w-8xl">
          {step === "products" && (
            <div className="bg-info/5 border-l-2 border-info rounded p-3 mb-6">
              <p className="text-sm text-foreground">
                <strong>Great!</strong> You've set up your reference data. Now add your first product using the categories, brands, and manufacturers you just created.
              </p>
            </div>
          )}
          {isQuickMode ? (
            <QuickItemForm onSuccess={handleSuccess} />
          ) : (
            <ItemForm onSuccess={handleSuccess} initialValues={initialValues} />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function CreateItemPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <div className="p-6">Loading...</div>
        </DashboardLayout>
      }
    >
      <CreateItemPageContent />
    </Suspense>
  );
}

