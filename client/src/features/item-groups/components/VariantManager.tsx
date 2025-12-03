/**
 * VariantManager Component
 * Manages variants within an item group
 */

"use client";

import { useState, useMemo, useEffect } from "react";
import { Layers, Plus, Save, X, Trash2 } from "lucide-react";
import { itemGroupService } from "../services/itemGroupService";
import type { ItemGroup, VariantFormValues } from "../types/itemGroup";
import { PRODUCT_STATUSES } from "@/features/items/constants";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import DataTable from "@/components/data-display/DataTable";
import type { ColumnDef } from "@/components/data-display/DataTable";
import { cn } from "@/lib/utils";

const defaultVariantForm: VariantFormValues = {
  sku: "",
  name: "",
  attributes: {},
  unitPrice: "",
  stockQuantity: "0",
  minStockLevel: "0",
  maxStockLevel: "",
  status: "ACTIVE",
};

interface VariantManagerProps {
  itemGroup: ItemGroup | null;
  onRefresh: () => Promise<void>;
}

export default function VariantManager({ itemGroup, onRefresh }: VariantManagerProps) {
  const [variantForm, setVariantForm] = useState<VariantFormValues>(defaultVariantForm);
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleAttributeChange = (attributeName: string, value: string) => {
    setVariantForm((prev) => ({
      ...prev,
      attributes: {
        ...prev.attributes,
        [attributeName]: value,
      },
    }));
  };

  const resetForm = () => {
    setVariantForm(defaultVariantForm);
    setEditingVariantId(null);
    setFormError(null);
  };

  const handleEditVariant = (variantId: string) => {
    const variant = itemGroup?.variants.find((v) => v.id === variantId);
    if (!variant) return;

    setVariantForm({
      sku: variant.sku,
      name: variant.name,
      attributes: variant.attributes,
      unitPrice: String(variant.unitPrice),
      stockQuantity: String(variant.stockQuantity),
      minStockLevel: String(variant.minStockLevel),
      maxStockLevel: variant.maxStockLevel ? String(variant.maxStockLevel) : "",
      status: variant.status,
    });
    setEditingVariantId(variantId);
  };

  const validateForm = (): boolean => {
    if (!variantForm.sku.trim()) {
      setFormError("SKU is required");
      return false;
    }
    if (!variantForm.name.trim()) {
      setFormError("Variant name is required");
      return false;
    }
    if (!variantForm.unitPrice.trim() || Number(variantForm.unitPrice) < 0) {
      setFormError("Unit price must be a positive number");
      return false;
    }

    if (itemGroup?.attributes?.length) {
      const missingAttributes = itemGroup.attributes.filter(
        (attribute) => attribute.required && !variantForm.attributes[attribute.name]
      );
      if (missingAttributes.length > 0) {
        setFormError(`Please select values for: ${missingAttributes.map((attr) => attr.name).join(", ")}`);
        return false;
      }
    }

    setFormError(null);
    return true;
  };

  const handleSubmit = async () => {
    if (!itemGroup || !validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        itemGroupId: itemGroup.id,
        sku: variantForm.sku.trim(),
        name: variantForm.name.trim(),
        attributes: variantForm.attributes,
        unitPrice: parseFloat(variantForm.unitPrice),
        stockQuantity: parseInt(variantForm.stockQuantity) || 0,
        minStockLevel: parseInt(variantForm.minStockLevel) || 0,
        maxStockLevel: variantForm.maxStockLevel ? parseInt(variantForm.maxStockLevel) : undefined,
        status: variantForm.status,
      };

      if (editingVariantId) {
        await itemGroupService.updateVariant(itemGroup.id, editingVariantId, {
          id: editingVariantId,
          ...payload,
        });
      } else {
        await itemGroupService.addVariant(itemGroup.id, payload);
      }

      resetForm();
      await onRefresh();
    } catch (error) {
      console.error(error);
      setFormError("Failed to save variant. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    if (!itemGroup) return;
    if (!confirm("Are you sure you want to delete this variant?")) return;

    try {
      await itemGroupService.deleteVariant(itemGroup.id, variantId);
      await onRefresh();
    } catch (error) {
      console.error(error);
      alert("Failed to delete variant. Please try again.");
    }
  };

  const columns: ColumnDef<ItemGroup["variants"][number]>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Variant",
        accessorKey: "name",
        cell: (row) => (
          <div>
            <div className="font-medium text-foreground">{row.name}</div>
            <div className="text-xs text-muted-foreground">SKU: {row.sku}</div>
          </div>
        ),
      },
      {
        id: "attributes",
        header: "Attributes",
        cell: (row) => (
          <div className="flex flex-wrap gap-2">
            {Object.entries(row.attributes || {}).map(([key, value]) => (
              <span
                key={`${row.id}-${key}`}
                className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                {key}: {value}
              </span>
            ))}
          </div>
        ),
      },
      {
        id: "unitPrice",
        header: "Price",
        accessorKey: "unitPrice",
        cell: (row) => (
          <span className="text-sm font-medium">${Number(row.unitPrice).toFixed(2)}</span>
        ),
      },
      {
        id: "stockQuantity",
        header: "Stock",
        accessorKey: "stockQuantity",
        cell: (row) => (
          <div className="text-sm">
            <span
              className={cn(
                row.stockQuantity <= row.minStockLevel && "text-warning font-medium"
              )}
            >
              {row.stockQuantity}
            </span>
            {row.minStockLevel > 0 && (
              <span className="text-xs text-muted-foreground ml-1">
                (min: {row.minStockLevel})
              </span>
            )}
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cell: (row) => (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium",
              row.status === "ACTIVE" && "bg-success/10 text-success",
              row.status === "INACTIVE" && "bg-muted text-muted-foreground",
              row.status === "DISCONTINUED" && "bg-warning/10 text-warning"
            )}
          >
            {row.status}
          </span>
        ),
      },
    ],
    []
  );

  if (!itemGroup) {
    return null;
  }

  return (
    <div className="space-y-6">
      <FormSection title="Variants" description="Manage product variants for different dosages, sizes, or configurations.">
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Variant Name" required>
              <input
                type="text"
                value={variantForm.name}
                onChange={(e) => setVariantForm((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                placeholder="e.g., Paracetamol 500mg"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField label="SKU" required>
              <input
                type="text"
                value={variantForm.sku}
                onChange={(e) => setVariantForm((prev) => ({ ...prev, sku: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                placeholder="e.g., PARA-500"
                disabled={isSubmitting}
              />
            </FormField>
          </div>

          {itemGroup.attributes.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {itemGroup.attributes.map((attribute) => (
                <FormField key={attribute.name} label={attribute.name} required={attribute.required}>
                  <select
                    value={variantForm.attributes[attribute.name] || ""}
                    onChange={(e) => handleAttributeChange(attribute.name, e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                    disabled={isSubmitting}
                  >
                    <option value="">Select {attribute.name}</option>
                    {attribute.values.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </FormField>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Unit Price" required>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  $
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={variantForm.unitPrice}
                  onChange={(e) => setVariantForm((prev) => ({ ...prev, unitPrice: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                  placeholder="0.00"
                  disabled={isSubmitting}
                />
              </div>
            </FormField>
            <FormField label="Status" required>
              <select
                value={variantForm.status}
                onChange={(e) => setVariantForm((prev) => ({ ...prev, status: e.target.value as typeof variantForm.status }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                disabled={isSubmitting}
              >
                {PRODUCT_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField label="Stock Quantity" required>
              <input
                type="number"
                min="0"
                value={variantForm.stockQuantity}
                onChange={(e) => setVariantForm((prev) => ({ ...prev, stockQuantity: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                placeholder="0"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField label="Min Stock Level" required>
              <input
                type="number"
                min="0"
                value={variantForm.minStockLevel}
                onChange={(e) => setVariantForm((prev) => ({ ...prev, minStockLevel: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                placeholder="0"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField label="Max Stock Level">
              <input
                type="number"
                min="0"
                value={variantForm.maxStockLevel}
                onChange={(e) => setVariantForm((prev) => ({ ...prev, maxStockLevel: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                placeholder="Optional"
                disabled={isSubmitting}
              />
            </FormField>
          </div>

          {formError && (
            <div className="rounded-lg border border-error bg-error/10 p-3 text-sm text-error">
              {formError}
            </div>
          )}

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="gap-2"
            >
              {editingVariantId ? (
                <>
                  <Save className="h-4 w-4" /> Update Variant
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" /> Add Variant
                </>
              )}
            </Button>
            {editingVariantId && (
              <Button type="button" variant="outline" onClick={resetForm} disabled={isSubmitting}>
                Cancel Edit
              </Button>
            )}
          </div>
        </div>
      </FormSection>

      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between pb-4">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Variants</h3>
            <p className="text-sm text-muted-foreground">
              {itemGroup.variants.length} {itemGroup.variants.length === 1 ? "variant" : "variants"} defined
            </p>
          </div>
        </div>

        {itemGroup.variants.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 p-8 text-center text-sm text-muted-foreground">
            <Layers className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
            <p>No variants yet. Add your first variant above.</p>
          </div>
        ) : (
          <DataTable
            data={itemGroup.variants}
            columns={columns}
            isLoading={false}
            rowActions={(variant) => isClient ? [
              {
                label: "Edit",
                onClick: () => handleEditVariant(variant.id),
                icon: <Save className="h-4 w-4" />,
              },
              {
                label: "Delete",
                onClick: () => handleDeleteVariant(variant.id),
                icon: <Trash2 className="h-4 w-4" />,
              },
            ] : []}
          />
        )}
      </div>
    </div>
  );
}












