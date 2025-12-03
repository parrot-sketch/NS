/**
 * ItemForm Component
 * Form for creating and editing items
 * Separation of concerns: Pure UI component, logic in useItemForm hook
 */

"use client";

import { useItemForm } from "../hooks/useItemForm";
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES, UNITS } from "../constants";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface ItemFormProps {
  itemId?: string; // For edit mode
  onSuccess?: () => void;
  onCancel?: () => void;
}

/**
 * ItemForm component
 * Handles both create and edit modes
 */
export default function ItemForm({
  itemId,
  onSuccess,
  onCancel,
}: ItemFormProps) {
  const {
    values,
    errors,
    isSubmitting,
    isLoading,
    setValue,
    handleSubmit,
    hasErrors,
  } = useItemForm({
    itemId,
    onSuccess: () => {
      onSuccess?.();
    },
  });

  const getFieldError = (field: string) => {
    return errors.find((e) => e.field === field)?.message;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">Loading item...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Information Section */}
      <FormSection title="Basic Information" required>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            label="SKU"
            required
            error={getFieldError("sku")}
            hint="Unique stock keeping unit identifier"
            htmlFor="sku"
          >
            <input
              id="sku"
              type="text"
              value={values.sku}
              onChange={(e) => setValue("sku", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("sku") && "border-error"
              )}
              placeholder="e.g., ASP-100-001"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Name"
            required
            error={getFieldError("name")}
            hint="Product name"
            htmlFor="name"
          >
            <input
              id="name"
              type="text"
              value={values.name}
              onChange={(e) => setValue("name", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("name") && "border-error"
              )}
              placeholder="e.g., Aspirin 100mg Tablets"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Category"
            required
            error={getFieldError("category")}
            htmlFor="category"
            className="md:col-span-2"
          >
            <select
              id="category"
              value={values.category}
              onChange={(e) => setValue("category", e.target.value as any)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("category") && "border-error"
              )}
              disabled={isSubmitting}
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Description"
            error={getFieldError("description")}
            hint="Optional product description"
            htmlFor="description"
            className="md:col-span-2"
          >
            <textarea
              id="description"
              value={values.description}
              onChange={(e) => setValue("description", e.target.value)}
              rows={3}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                "resize-none",
                getFieldError("description") && "border-error"
              )}
              placeholder="Product description..."
              disabled={isSubmitting}
            />
          </FormField>
        </div>
      </FormSection>

      {/* Pricing Section */}
      <FormSection title="Pricing" required>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            label="Unit"
            required
            error={getFieldError("unit")}
            hint="Unit of measurement"
            htmlFor="unit"
          >
            <select
              id="unit"
              value={values.unit}
              onChange={(e) => setValue("unit", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("unit") && "border-error"
              )}
              disabled={isSubmitting}
            >
              {UNITS.map((unit) => (
                <option key={unit.value} value={unit.value}>
                  {unit.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Unit Price"
            required
            error={getFieldError("unitPrice")}
            hint="Price per unit"
            htmlFor="unitPrice"
          >
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                $
              </span>
              <input
                id="unitPrice"
                type="number"
                step="0.01"
                min="0"
                value={values.unitPrice}
                onChange={(e) => setValue("unitPrice", e.target.value)}
                className={cn(
                  "w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm",
                  "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                  getFieldError("unitPrice") && "border-error"
                )}
                placeholder="0.00"
                disabled={isSubmitting}
              />
            </div>
          </FormField>
        </div>
      </FormSection>

      {/* Inventory Section */}
      <FormSection title="Inventory" required>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormField
            label="Stock Quantity"
            required
            error={getFieldError("stockQuantity")}
            hint="Current stock level"
            htmlFor="stockQuantity"
          >
            <input
              id="stockQuantity"
              type="number"
              min="0"
              value={values.stockQuantity}
              onChange={(e) => setValue("stockQuantity", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("stockQuantity") && "border-error"
              )}
              placeholder="0"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Min Stock Level"
            required
            error={getFieldError("minStockLevel")}
            hint="Alert when stock falls below this"
            htmlFor="minStockLevel"
          >
            <input
              id="minStockLevel"
              type="number"
              min="0"
              value={values.minStockLevel}
              onChange={(e) => setValue("minStockLevel", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("minStockLevel") && "border-error"
              )}
              placeholder="0"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Max Stock Level"
            error={getFieldError("maxStockLevel")}
            hint="Optional maximum stock level"
            htmlFor="maxStockLevel"
          >
            <input
              id="maxStockLevel"
              type="number"
              min="0"
              value={values.maxStockLevel}
              onChange={(e) => setValue("maxStockLevel", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("maxStockLevel") && "border-error"
              )}
              placeholder="Optional"
              disabled={isSubmitting}
            />
          </FormField>
        </div>
      </FormSection>

      {/* Additional Information Section */}
      <FormSection title="Additional Information" collapsible defaultCollapsed>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            label="Manufacturer"
            error={getFieldError("manufacturer")}
            hint="Product manufacturer"
            htmlFor="manufacturer"
          >
            <input
              id="manufacturer"
              type="text"
              value={values.manufacturer}
              onChange={(e) => setValue("manufacturer", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("manufacturer") && "border-error"
              )}
              placeholder="Manufacturer name"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Batch Number"
            error={getFieldError("batchNumber")}
            hint="Product batch/lot number"
            htmlFor="batchNumber"
          >
            <input
              id="batchNumber"
              type="text"
              value={values.batchNumber}
              onChange={(e) => setValue("batchNumber", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("batchNumber") && "border-error"
              )}
              placeholder="Batch number"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Expiry Date"
            error={getFieldError("expiryDate")}
            hint="Product expiration date"
            htmlFor="expiryDate"
          >
            <input
              id="expiryDate"
              type="date"
              value={values.expiryDate}
              onChange={(e) => setValue("expiryDate", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("expiryDate") && "border-error"
              )}
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            label="Status"
            required
            error={getFieldError("status")}
            htmlFor="status"
          >
            <select
              id="status"
              value={values.status}
              onChange={(e) => setValue("status", e.target.value as any)}
              className={cn(
                "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                getFieldError("status") && "border-error"
              )}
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
      </FormSection>

      {/* General Error */}
      {getFieldError("general") && (
        <div className="rounded-lg border border-error bg-error/10 p-4 text-sm text-error">
          {getFieldError("general")}
        </div>
      )}

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isSubmitting || hasErrors}>
          {isSubmitting ? "Saving..." : itemId ? "Update Item" : "Create Item"}
        </Button>
      </div>
    </form>
  );
}

