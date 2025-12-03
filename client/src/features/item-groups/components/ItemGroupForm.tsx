/**
 * ItemGroupForm Component
 * Form for creating and editing item groups (variants)
 */

"use client";

import { useState } from "react";
import { useItemGroupForm } from "../hooks/useItemGroupForm";
import { PRODUCT_CATEGORIES } from "@/features/items/constants";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { VariantAttribute } from "../types/itemGroup";

export interface ItemGroupFormProps {
  itemGroupId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function ItemGroupForm({ itemGroupId, onSuccess, onCancel }: ItemGroupFormProps) {
  const {
    values,
    errors,
    isSubmitting,
    isLoading,
    setValue,
    addAttribute,
    updateAttribute,
    removeAttribute,
    handleSubmit,
    hasErrors,
  } = useItemGroupForm({
    itemGroupId,
    onSuccess: () => onSuccess?.(),
  });

  const [attributeName, setAttributeName] = useState("");
  const [attributeValues, setAttributeValues] = useState("");
  const [attributeRequired, setAttributeRequired] = useState(true);

  const getFieldError = (field: string) => errors.find((error) => error.field === field)?.message;

  const handleAddAttribute = () => {
    const trimmedName = attributeName.trim();
    if (!trimmedName) return;

    const valuesArray = attributeValues
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    if (valuesArray.length === 0) return;

    const newAttribute: VariantAttribute = {
      name: trimmedName,
      values: valuesArray,
      required: attributeRequired,
    };

    addAttribute(newAttribute);
    setAttributeName("");
    setAttributeValues("");
    setAttributeRequired(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">Loading item group...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Information */}
      <FormSection title="Basic Information" required>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Group Name" required error={getFieldError("name")} htmlFor="name" className="md:col-span-2">
            <input
              id="name"
              type="text"
              value={values.name}
              onChange={(e) => setValue("name", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              placeholder="e.g., Paracetamol"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Category" required error={getFieldError("category")} htmlFor="category">
            <select
              id="category"
              value={values.category}
              onChange={(e) => setValue("category", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              disabled={isSubmitting}
            >
              {PRODUCT_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Manufacturer" htmlFor="manufacturer">
            <input
              id="manufacturer"
              type="text"
              value={values.manufacturer}
              onChange={(e) => setValue("manufacturer", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              placeholder="Select or add manufacturer"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Brand" htmlFor="brand">
            <input
              id="brand"
              type="text"
              value={values.brand}
              onChange={(e) => setValue("brand", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              placeholder="Select or add brand"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Description" htmlFor="description" className="md:col-span-2">
            <textarea
              id="description"
              value={values.description}
              onChange={(e) => setValue("description", e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 resize-none"
              placeholder="Describe the item group..."
              disabled={isSubmitting}
            />
          </FormField>
        </div>
      </FormSection>

      {/* Attributes */}
      <FormSection title="Variant Attributes" description="Define the attributes that differentiate variants (e.g., Size, Dosage, Color)." required>
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField label="Attribute Name" required error={getFieldError("attribute-name")} htmlFor="attributeName">
              <input
                id="attributeName"
                type="text"
                value={attributeName}
                onChange={(e) => setAttributeName(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                placeholder="e.g., Dosage"
                disabled={isSubmitting}
              />
            </FormField>
            <FormField label="Values (comma separated)" required error={getFieldError("attribute-values")} htmlFor="attributeValues" className="md:col-span-2">
              <input
                id="attributeValues"
                type="text"
                value={attributeValues}
                onChange={(e) => setAttributeValues(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                placeholder="e.g., 100mg, 200mg, 500mg"
                disabled={isSubmitting}
              />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={attributeRequired}
                onChange={(e) => setAttributeRequired(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary"
                disabled={isSubmitting}
              />
              Required attribute
            </label>
            <Button
              type="button"
              onClick={handleAddAttribute}
              variant="secondary"
              disabled={isSubmitting || !attributeName.trim() || !attributeValues.trim()}
            >
              Add Attribute
            </Button>
          </div>

          {values.attributes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              No attributes defined yet. Add attributes to define how variants differ.
            </div>
          ) : (
            <div className="space-y-4">
              {values.attributes.map((attribute, index) => (
                <div
                  key={attribute.name}
                  className="rounded-lg border border-border bg-card/60 p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-foreground">
                          {attribute.name}
                        </h4>
                        {attribute.required && (
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                            Required
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {attribute.values.join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setAttributeName(attribute.name);
                          setAttributeValues(attribute.values.join(", "));
                          setAttributeRequired(attribute.required ?? false);
                          removeAttribute(index);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeAttribute(index)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </FormSection>

      {getFieldError("general") && (
        <div className="rounded-lg border border-error bg-error/10 p-4 text-sm text-error">
          {getFieldError("general")}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isSubmitting || hasErrors}>
          {isSubmitting ? "Saving..." : itemGroupId ? "Update Item Group" : "Create Item Group"}
        </Button>
      </div>
    </form>
  );
}

