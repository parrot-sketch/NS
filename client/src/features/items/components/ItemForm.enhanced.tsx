/**
 * Enhanced ItemForm Component
 * Zoho-inspired comprehensive form with all sections
 * Separation of concerns: Pure UI component, logic in useItemForm hook
 */

"use client";

import { useState } from "react";
import { useItemForm } from "../hooks/useItemForm";
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES, UNITS } from "../constants";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import ImageUpload from "@/components/forms/ImageUpload";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface ItemFormProps {
  itemId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

/**
 * Enhanced ItemForm component
 * Matches Zoho's comprehensive form structure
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

  const [images, setImages] = useState<File[]>([]);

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
      {/* Type Selection */}
      <FormSection title="Type" required>
        <div className="flex gap-6">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="type"
              value="GOODS"
              checked={values.type === "GOODS"}
              onChange={(e) => setValue("type", e.target.value as any)}
              disabled={isSubmitting}
              className="h-4 w-4 text-primary"
            />
            <span className="text-sm font-medium">Goods</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="type"
              value="SERVICE"
              checked={values.type === "SERVICE"}
              onChange={(e) => setValue("type", e.target.value as any)}
              disabled={isSubmitting}
              className="h-4 w-4 text-primary"
            />
            <span className="text-sm font-medium">Service</span>
          </label>
        </div>
      </FormSection>

      {/* Basic Details */}
      <FormSection title="Basic Details" required>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            label="Name"
            required
            error={getFieldError("name")}
            htmlFor="name"
            className="md:col-span-2"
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
            label="SKU"
            error={getFieldError("sku")}
            hint="Unique stock keeping unit"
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
            label="Unit"
            required
            error={getFieldError("unit")}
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

          <div className="flex items-center gap-2 md:col-span-2">
            <input
              id="returnable"
              type="checkbox"
              checked={values.returnable}
              onChange={(e) => setValue("returnable", e.target.checked)}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-border text-primary"
            />
            <label htmlFor="returnable" className="text-sm font-medium">
              Returnable Item
            </label>
          </div>
        </div>
      </FormSection>

      {/* Image Upload */}
      {values.type === "GOODS" && (
        <FormSection title="Images" collapsible defaultCollapsed>
          <ImageUpload
            value={images}
            onChange={setImages}
            maxFiles={15}
            maxSizeMB={5}
            disabled={isSubmitting}
          />
        </FormSection>
      )}

      {/* Physical Attributes */}
      {values.type === "GOODS" && (
        <FormSection title="Physical Attributes" collapsible defaultCollapsed>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <FormField label="Dimensions (Length × Width × Height)" htmlFor="dimensions">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={values.length}
                    onChange={(e) => setValue("length", e.target.value)}
                    placeholder="Length"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                  />
                  <span className="text-muted-foreground">×</span>
                  <input
                    type="number"
                    step="0.01"
                    value={values.width}
                    onChange={(e) => setValue("width", e.target.value)}
                    placeholder="Width"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                  />
                  <span className="text-muted-foreground">×</span>
                  <input
                    type="number"
                    step="0.01"
                    value={values.height}
                    onChange={(e) => setValue("height", e.target.value)}
                    placeholder="Height"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    disabled={isSubmitting}
                  />
                  <select
                    value={values.dimensionUnit}
                    onChange={(e) => setValue("dimensionUnit", e.target.value)}
                    className="w-20 rounded-lg border border-border bg-background px-2 py-2 text-sm"
                    disabled={isSubmitting}
                  >
                    <option value="cm">cm</option>
                    <option value="m">m</option>
                    <option value="in">in</option>
                    <option value="ft">ft</option>
                  </select>
                </div>
              </FormField>
            </div>

            <FormField label="Weight" htmlFor="weight">
              <div className="flex items-center gap-2">
                <input
                  id="weight"
                  type="number"
                  step="0.01"
                  value={values.weight}
                  onChange={(e) => setValue("weight", e.target.value)}
                  placeholder="Weight"
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                />
                <select
                  value={values.weightUnit}
                  onChange={(e) => setValue("weightUnit", e.target.value)}
                  className="w-20 rounded-lg border border-border bg-background px-2 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  <option value="kg">kg</option>
                  <option value="g">g</option>
                  <option value="lb">lb</option>
                  <option value="oz">oz</option>
                </select>
              </div>
            </FormField>
          </div>
        </FormSection>
      )}

      {/* Identification/Categorization */}
      <FormSection title="Identification" collapsible defaultCollapsed>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Manufacturer" htmlFor="manufacturer">
            <input
              id="manufacturer"
              type="text"
              value={values.manufacturer}
              onChange={(e) => setValue("manufacturer", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Select or Add Manufacturer"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Brand" htmlFor="brand">
            <input
              id="brand"
              type="text"
              value={values.brand}
              onChange={(e) => setValue("brand", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Select or Add Brand"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="UPC" htmlFor="upc">
            <input
              id="upc"
              type="text"
              value={values.upc}
              onChange={(e) => setValue("upc", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Universal Product Code"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="MPN" htmlFor="mpn">
            <input
              id="mpn"
              type="text"
              value={values.mpn}
              onChange={(e) => setValue("mpn", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Manufacturer Part Number"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="EAN" htmlFor="ean">
            <input
              id="ean"
              type="text"
              value={values.ean}
              onChange={(e) => setValue("ean", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="European Article Number"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="ISBN" htmlFor="isbn">
            <input
              id="isbn"
              type="text"
              value={values.isbn}
              onChange={(e) => setValue("isbn", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="International Standard Book Number"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Batch Number" htmlFor="batchNumber">
            <input
              id="batchNumber"
              type="text"
              value={values.batchNumber}
              onChange={(e) => setValue("batchNumber", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Batch/Lot number"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Category" required htmlFor="category">
            <select
              id="category"
              value={values.category}
              onChange={(e) => setValue("category", e.target.value as any)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              disabled={isSubmitting}
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </FormSection>

      {/* Sales Information */}
      <FormSection title="Sales Information" required>
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              id="sellable"
              type="checkbox"
              checked={values.sellable}
              onChange={(e) => setValue("sellable", e.target.checked)}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-border text-primary"
            />
            <label htmlFor="sellable" className="text-sm font-medium">
              Sellable
            </label>
          </div>

          {values.sellable && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField
                label="Selling Price"
                required
                error={getFieldError("sellingPrice")}
                htmlFor="sellingPrice"
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <input
                    id="sellingPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={values.sellingPrice}
                    onChange={(e) => setValue("sellingPrice", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm",
                      "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                      getFieldError("sellingPrice") && "border-error"
                    )}
                    placeholder="0.00"
                    disabled={isSubmitting}
                  />
                </div>
              </FormField>

              <FormField label="Account" htmlFor="salesAccount">
                <select
                  id="salesAccount"
                  value={values.salesAccount}
                  onChange={(e) => setValue("salesAccount", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  <option value="">Select an account</option>
                  <option value="sales">Sales</option>
                </select>
              </FormField>

              <FormField label="Description" htmlFor="salesDescription" className="md:col-span-2">
                <textarea
                  id="salesDescription"
                  value={values.salesDescription}
                  onChange={(e) => setValue("salesDescription", e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none"
                  placeholder="Sales description..."
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Tax" htmlFor="salesTax">
                <select
                  id="salesTax"
                  value={values.salesTax}
                  onChange={(e) => setValue("salesTax", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  <option value="">Select a Tax</option>
                </select>
              </FormField>
            </div>
          )}
        </div>
      </FormSection>

      {/* Purchase Information */}
      <FormSection title="Purchase Information" required>
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              id="purchasable"
              type="checkbox"
              checked={values.purchasable}
              onChange={(e) => setValue("purchasable", e.target.checked)}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-border text-primary"
            />
            <label htmlFor="purchasable" className="text-sm font-medium">
              Purchasable
            </label>
          </div>

          {values.purchasable && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField
                label="Cost Price"
                required
                error={getFieldError("costPrice")}
                htmlFor="costPrice"
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <input
                    id="costPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={values.costPrice}
                    onChange={(e) => setValue("costPrice", e.target.value)}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm",
                      "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                      getFieldError("costPrice") && "border-error"
                    )}
                    placeholder="0.00"
                    disabled={isSubmitting}
                  />
                </div>
              </FormField>

              <FormField label="Account" htmlFor="purchaseAccount">
                <select
                  id="purchaseAccount"
                  value={values.purchaseAccount}
                  onChange={(e) => setValue("purchaseAccount", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  <option value="">Select an account</option>
                  <option value="cogs">Cost of Goods Sold</option>
                </select>
              </FormField>

              <FormField label="Description" htmlFor="purchaseDescription" className="md:col-span-2">
                <textarea
                  id="purchaseDescription"
                  value={values.purchaseDescription}
                  onChange={(e) => setValue("purchaseDescription", e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none"
                  placeholder="Purchase description..."
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Tax" htmlFor="purchaseTax">
                <select
                  id="purchaseTax"
                  value={values.purchaseTax}
                  onChange={(e) => setValue("purchaseTax", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  <option value="">Select a Tax</option>
                </select>
              </FormField>

              <FormField label="Preferred Vendor" htmlFor="preferredVendor">
                <input
                  id="preferredVendor"
                  type="text"
                  value={values.preferredVendor}
                  onChange={(e) => setValue("preferredVendor", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Select or Add Vendor"
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          )}
        </div>
      </FormSection>

      {/* Inventory Tracking */}
      <FormSection title="Inventory Tracking" required>
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              id="trackInventory"
              type="checkbox"
              checked={values.trackInventory}
              onChange={(e) => setValue("trackInventory", e.target.checked)}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-border text-primary"
            />
            <label htmlFor="trackInventory" className="text-sm font-medium">
              Track Inventory for this item
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            You cannot enable/disable inventory tracking once you've created transactions for this item.
          </p>

          {values.trackInventory && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Inventory Account" htmlFor="inventoryAccount">
                <select
                  id="inventoryAccount"
                  value={values.inventoryAccount}
                  onChange={(e) => setValue("inventoryAccount", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  <option value="">Select an account</option>
                </select>
              </FormField>

              <FormField 
                label="Inventory Valuation Method" 
                htmlFor="valuationMethod"
                hint="Method used to calculate cost of goods sold (COGS)"
              >
                <select
                  id="valuationMethod"
                  value={values.valuationMethod}
                  onChange={(e) => setValue("valuationMethod", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  disabled={isSubmitting}
                >
                  <option value="FEFO">FEFO (First Expiry First Out) - Recommended for medical inventory</option>
                  <option value="FIFO">FIFO (First In, First Out)</option>
                  <option value="LIFO">LIFO (Last In, First Out) - US only, IFRS prohibited</option>
                  <option value="WEIGHTED_AVERAGE">Weighted Average Cost</option>
                  <option value="SPECIFIC_ID">Specific Identification</option>
                  <option value="STANDARD_COST">Standard Cost</option>
                </select>
              </FormField>

              <FormField
                label="Reorder Point"
                error={getFieldError("reorderPoint")}
                hint="Alert when stock falls below this"
                htmlFor="reorderPoint"
              >
                <input
                  id="reorderPoint"
                  type="number"
                  min="0"
                  value={values.reorderPoint}
                  onChange={(e) => setValue("reorderPoint", e.target.value)}
                  className={cn(
                    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm",
                    "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                    getFieldError("reorderPoint") && "border-error"
                  )}
                  placeholder="0"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField
                label="Stock Quantity"
                error={getFieldError("stockQuantity")}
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
                error={getFieldError("minStockLevel")}
                htmlFor="minStockLevel"
              >
                <input
                  id="minStockLevel"
                  type="number"
                  min="0"
                  value={values.minStockLevel}
                  onChange={(e) => setValue("minStockLevel", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="0"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField
                label="Max Stock Level"
                error={getFieldError("maxStockLevel")}
                htmlFor="maxStockLevel"
              >
                <input
                  id="maxStockLevel"
                  type="number"
                  min="0"
                  value={values.maxStockLevel}
                  onChange={(e) => setValue("maxStockLevel", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Optional"
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          )}

          <div className="rounded-lg border border-info bg-info/10 p-3 text-sm text-info">
            <strong>NOTE:</strong> You can add opening stock on the Item Details page.
          </div>
        </div>
      </FormSection>

      {/* Additional Information */}
      <FormSection title="Additional Information" collapsible defaultCollapsed>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Description" htmlFor="description">
            <textarea
              id="description"
              value={values.description}
              onChange={(e) => setValue("description", e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none"
              placeholder="General description..."
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Expiry Date" htmlFor="expiryDate">
            <input
              id="expiryDate"
              type="date"
              value={values.expiryDate}
              onChange={(e) => setValue("expiryDate", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Status" required htmlFor="status">
            <select
              id="status"
              value={values.status}
              onChange={(e) => setValue("status", e.target.value as any)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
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

















