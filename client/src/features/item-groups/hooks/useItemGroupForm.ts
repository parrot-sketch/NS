/**
 * useItemGroupForm Hook
 * Handles form logic for creating and editing item groups
 * Separation of concerns: Form state, validation, submission logic
 */

"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { itemGroupService } from "../services/itemGroupService";
import type {
  ItemGroup,
  ItemGroupFormValues,
  CreateItemGroupData,
  UpdateItemGroupData,
  VariantAttribute,
} from "../types/itemGroup";

export interface UseItemGroupFormOptions {
  itemGroupId?: string;
  initialValues?: Partial<ItemGroupFormValues>;
  onSuccess?: (itemGroup: ItemGroup) => void;
  onError?: (error: Error) => void;
}

export interface FormError {
  field: string;
  message: string;
}

export interface UseItemGroupFormReturn {
  values: ItemGroupFormValues;
  errors: FormError[];
  isSubmitting: boolean;
  isLoading: boolean;
  setValue: (field: keyof ItemGroupFormValues, value: string | VariantAttribute[]) => void;
  setAttributes: (attributes: VariantAttribute[]) => void;
  addAttribute: (attribute: VariantAttribute) => void;
  updateAttribute: (index: number, attribute: VariantAttribute) => void;
  removeAttribute: (index: number) => void;
  validate: () => boolean;
  handleSubmit: (e?: React.FormEvent) => Promise<void>;
  reset: () => void;
  hasErrors: boolean;
}

const defaultValues: ItemGroupFormValues = {
  name: "",
  description: "",
  category: "MEDICATION",
  manufacturer: "",
  brand: "",
  attributes: [],
};

const validateAttribute = (attribute: VariantAttribute, index: number, allAttributes: VariantAttribute[]): string | null => {
  if (!attribute.name.trim()) {
    return `Attribute #${index + 1} name is required`;
  }

  const duplicate = allAttributes
    .filter((_, idx) => idx !== index)
    .some((attr) => attr.name.trim().toLowerCase() === attribute.name.trim().toLowerCase());

  if (duplicate) {
    return `Attribute name \"${attribute.name}\" must be unique`;
  }

  if (!attribute.values || attribute.values.length === 0) {
    return `Attribute \"${attribute.name}\" must have at least one value`;
  }

  return null;
};

export function useItemGroupForm(options: UseItemGroupFormOptions = {}): UseItemGroupFormReturn {
  const { itemGroupId, initialValues, onSuccess, onError } = options;
  const router = useRouter();

  const [values, setValues] = useState<ItemGroupFormValues>({
    ...defaultValues,
    ...initialValues,
  });
  const [errors, setErrors] = useState<FormError[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(!!itemGroupId);

  useEffect(() => {
    if (itemGroupId) {
      setIsLoading(true);
      itemGroupService
        .getItemGroupById(itemGroupId)
        .then((response) => {
          if (response.data) {
            const group = response.data;
            setValues({
              name: group.name,
              description: group.description || "",
              category: group.category,
              manufacturer: group.manufacturer || "",
              brand: group.brand || "",
              attributes: group.attributes || [],
            });
          }
        })
        .catch((err) => {
          onError?.(err instanceof Error ? err : new Error("Failed to load item group"));
        })
        .finally(() => setIsLoading(false));
    }
  }, [itemGroupId, onError]);

  const setValue = useCallback(
    (field: keyof ItemGroupFormValues, value: string | VariantAttribute[]) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => prev.filter((error) => error.field !== field));
    },
    []
  );

  const setAttributes = useCallback((attributes: VariantAttribute[]) => {
    setValue("attributes", attributes);
  }, [setValue]);

  const addAttribute = useCallback(
    (attribute: VariantAttribute) => {
      setAttributes([...(values.attributes || []), attribute]);
    },
    [setAttributes, values.attributes]
  );

  const updateAttribute = useCallback(
    (index: number, attribute: VariantAttribute) => {
      const newAttributes = [...values.attributes];
      newAttributes[index] = attribute;
      setAttributes(newAttributes);
    },
    [setAttributes, values.attributes]
  );

  const removeAttribute = useCallback(
    (index: number) => {
      setAttributes(values.attributes.filter((_, idx) => idx !== index));
    },
    [setAttributes, values.attributes]
  );

  const validate = useCallback((): boolean => {
    const newErrors: FormError[] = [];

    if (!values.name.trim()) {
      newErrors.push({ field: "name", message: "Name is required" });
    }

    if (!values.category) {
      newErrors.push({ field: "category", message: "Category is required" });
    }

    values.attributes.forEach((attribute, index) => {
      const error = validateAttribute(attribute, index, values.attributes);
      if (error) {
        newErrors.push({ field: `attribute-${index}`, message: error });
      }
    });

    setErrors(newErrors);
    return newErrors.length === 0;
  }, [values]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      if (!validate()) {
        return;
      }

      setIsSubmitting(true);
      setErrors([]);

      try {
        const payload: CreateItemGroupData = {
          name: values.name.trim(),
          description: values.description.trim() || undefined,
          category: values.category,
          manufacturer: values.manufacturer.trim() || undefined,
          brand: values.brand.trim() || undefined,
          attributes: values.attributes.map((attribute) => ({
            name: attribute.name.trim(),
            values: attribute.values.map((value) => value.trim()).filter(Boolean),
            required: attribute.required ?? false,
          })),
        };

        let result: ItemGroup;

        if (itemGroupId) {
          const response = await itemGroupService.updateItemGroup(itemGroupId, {
            id: itemGroupId,
            ...payload,
          } as UpdateItemGroupData);
          if (!response.data) {
            throw new Error("Failed to update item group");
          }
          result = response.data;
        } else {
          const response = await itemGroupService.createItemGroup(payload);
          if (!response.data) {
            throw new Error("Failed to create item group");
          }
          result = response.data;
        }

        onSuccess?.(result);
        router.push(`/items/groups/${result.id}`);
      } catch (err) {
        const error = err instanceof Error ? err : new Error("Failed to save item group");
        setErrors([{ field: "general", message: error.message }]);
        onError?.(error);
      } finally {
        setIsSubmitting(false);
      }
    },
    [itemGroupId, onSuccess, onError, router, validate, values]
  );

  const reset = useCallback(() => {
    setValues({ ...defaultValues, ...initialValues });
    setErrors([]);
  }, [initialValues]);

  const hasErrors = errors.length > 0;

  return {
    values,
    errors,
    isSubmitting,
    isLoading,
    setValue,
    setAttributes,
    addAttribute,
    updateAttribute,
    removeAttribute,
    validate,
    handleSubmit,
    reset,
    hasErrors,
  };
}


















