/**
 * useItemForm Hook
 * Business logic for item form (create/edit)
 * Separation of concerns: Form state, validation, submission logic
 */

import { useState, useCallback, useEffect } from "react";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { itemService } from "@/services/itemService";
import { useDefaultLocation } from "@/features/locations/hooks/useLocations";
import type { Item, CreateItemData, UpdateItemData, ItemFormValues } from "../types/item";

export interface UseItemFormOptions {
  itemId?: string; // For edit mode
  initialValues?: Partial<ItemFormValues>;
  onSuccess?: (item: Item) => void;
  onError?: (error: Error) => void;
}

export interface FormError {
  field: string;
  message: string;
}

export interface UseItemFormReturn {
  values: ItemFormValues;
  errors: FormError[];
  isSubmitting: boolean;
  isLoading: boolean;
  setValue: (field: keyof ItemFormValues, value: string | boolean) => void;
  setValues: (values: Partial<ItemFormValues>) => void;
  validate: () => boolean;
  handleSubmit: (e?: React.FormEvent) => Promise<void>;
  reset: () => void;
  hasErrors: boolean;
}

/**
 * Default form values
 */
const defaultValues: ItemFormValues = {
  // Type & Basic
  type: "GOODS",
  sku: "",
  name: "",
  unit: "unit",
  returnable: false,
  
  // Description
  description: "",
  category: "MEDICATION",
  
  // Physical Attributes
  length: "",
  width: "",
  height: "",
  dimensionUnit: "cm",
  weight: "",
  weightUnit: "kg",
  
  // Identification
  manufacturer: "",
  brand: "",
  upc: "",
  mpn: "",
  ean: "",
  isbn: "",
  batchNumber: "",
  
  // Medical Barcode Identifiers
  gtin: "",
  ndc: "",
  udi: "",
  serialNumber: "",
  
  // Sales Information
  sellable: true,
  sellingPrice: "",
  unitPrice: "",
  salesAccount: "",
  salesDescription: "",
  salesTax: "",
  
  // Purchase Information
  purchasable: true,
  costPrice: "",
  purchaseAccount: "",
  purchaseDescription: "",
  purchaseTax: "",
  preferredVendor: "",
  
  // Inventory Tracking
  trackInventory: true,
  inventoryAccount: "",
  valuationMethod: "FEFO", // Default to FEFO (recommended for medical inventory)
  reorderPoint: "",
  stockQuantity: "0",
  locationId: "", // Will be set to default location if available
  minStockLevel: "0",
  maxStockLevel: "",
  
  // Additional
  expiryDate: "",
  status: "ACTIVE",
};

/**
 * Validation rules
 */
const validateField = (
  field: keyof ItemFormValues,
  value: string
): string | null => {
  switch (field) {
    case "sku":
      if (!value.trim()) return "SKU is required";
      if (value.length < 3) return "SKU must be at least 3 characters";
      break;
    case "name":
      if (!value.trim()) return "Name is required";
      if (value.length < 2) return "Name must be at least 2 characters";
      break;
    case "sellingPrice":
      if (value.trim()) {
        const price = parseFloat(value);
        if (isNaN(price) || price < 0) return "Selling price must be a valid positive number";
      }
      break;
    case "costPrice":
      if (value.trim()) {
        const price = parseFloat(value);
        if (isNaN(price) || price < 0) return "Cost price must be a valid positive number";
      }
      break;
    case "stockQuantity":
      const stock = parseInt(value);
      if (isNaN(stock) || stock < 0) return "Stock quantity must be a valid non-negative number";
      break;
    case "minStockLevel":
      const minStock = parseInt(value);
      if (isNaN(minStock) || minStock < 0) return "Min stock level must be a valid non-negative number";
      break;
    case "maxStockLevel":
      if (value.trim()) {
        const maxStock = parseInt(value);
        if (isNaN(maxStock) || maxStock < 0) return "Max stock level must be a valid positive number";
      }
      break;
    case "category":
      if (!value) return "Category is required";
      break;
    case "unit":
      if (!value.trim()) return "Unit is required";
      break;
  }
  return null;
};

/**
 * Custom hook for item form management
 */
export function useItemForm(options: UseItemFormOptions = {}): UseItemFormReturn {
  const { itemId, initialValues, onSuccess, onError } = options;
  const router = useRouter();
  const queryClient = useQueryClient();
  
  const [values, setValuesState] = useState<ItemFormValues>(() => ({
    ...defaultValues,
    ...initialValues,
  }));
  const [errors, setErrors] = useState<FormError[]>([]);
  
  // Get default location for auto-setting locationId
  const { data: defaultLocation } = useDefaultLocation();

  // Load item data for edit mode with React Query
  const { data: item, isLoading: isLoadingItem } = useQuery({
    queryKey: ["items", itemId],
    queryFn: async () => {
      if (!itemId) return null;
      const response = await itemService.getItemById(itemId);
      return response.data || null;
    },
    enabled: !!itemId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Update form values when item loads
  useEffect(() => {
    if (item) {
      // Try to get locationId from first inventory location, or use default location
      let locationId = "";
      if (item.inventoryStatus?.locations && item.inventoryStatus.locations.length > 0) {
        // Use the first location that has stock
        const locationWithStock = item.inventoryStatus.locations.find(loc => loc.quantity > 0);
        if (locationWithStock) {
          locationId = locationWithStock.locationId;
        } else {
          // If no stock, use first location anyway
          locationId = item.inventoryStatus.locations[0].locationId;
        }
      } else if (defaultLocation?.id) {
        // Fall back to default location if no inventory locations found
        locationId = defaultLocation.id;
      }
      
      setValuesState({
        ...defaultValues,
        sku: item.sku,
        name: item.name,
        description: item.description || "",
        category: item.category,
        unit: item.unit,
        // Map unitPrice to sellingPrice (assuming sellable by default)
        sellingPrice: String(item.unitPrice),
        costPrice: String(item.unitPrice), // Default to same price
        stockQuantity: String(item.stockQuantity),
        locationId: locationId, // Set locationId from inventory or default
        minStockLevel: String(item.minStockLevel),
        reorderPoint: String(item.minStockLevel), // Map minStockLevel to reorderPoint
        maxStockLevel: item.maxStockLevel ? String(item.maxStockLevel) : "",
        expiryDate: item.expiryDate || "",
        batchNumber: item.batchNumber || "",
        manufacturer: item.manufacturer?.name || "",
        status: item.status,
        // Account IDs (from account relations)
        salesAccount: item.salesAccount?.id || "",
        purchaseAccount: item.purchaseAccount?.id || "",
        inventoryAccount: item.inventoryAccount?.id || "",
        // Map costingMethod to valuationMethod (if available)
        valuationMethod: (item as any).costingMethod || "FEFO",
      });
    }
  }, [item, defaultLocation]);

  // Helper to extract field-level errors from backend messages
  const mapCreateErrorToFormErrors = (err: unknown): FormError[] => {
    const errors: FormError[] = [];
    
    // Axios error with backend payload
    if (isAxiosError(err)) {
      const responseData = err.response?.data as any;
      
      // Handle NestJS validation errors (array of messages)
      if (Array.isArray(responseData?.message)) {
        responseData.message.forEach((msg: string) => {
          // Try to extract field name from validation message
          // Format: "property should not be empty" or "name must be a string"
          const fieldMatch = msg.match(/(\w+)\s+(should|must|is)/i);
          if (fieldMatch) {
            const fieldName = fieldMatch[1].toLowerCase();
            // Map backend field names to form field names
            const fieldMapping: Record<string, string> = {
              sku: "sku",
              name: "name",
              category: "category",
              unit: "unit",
              unitprice: "unitPrice",
              stockquantity: "stockQuantity",
              locationid: "locationId",
              minstocklevel: "minStockLevel",
              maxstocklevel: "maxStockLevel",
            };
            const formField = fieldMapping[fieldName] || fieldName;
            errors.push({ field: formField, message: msg });
          } else {
            // Generic validation error
            errors.push({ field: "general", message: msg });
          }
        });
        if (errors.length > 0) return errors;
      }
      
      // Handle single message string
      const message = responseData?.message || err.message;
      
      if (typeof message === "string") {
        // SKU uniqueness
        if (message.includes("Product with SKU") || message.includes("SKU") && message.includes("already exists")) {
          return [
            {
              field: "sku",
              message:
                "This SKU already exists in your catalog. Update the existing item or choose a different SKU.",
            },
          ];
        }

        // Location errors
        if (message.includes("Location") && (message.includes("not found") || message.includes("not active"))) {
          return [
            {
              field: "locationId",
              message: message.includes("not active") 
                ? "The selected location is not active. Please select an active location."
                : "The selected location was not found. Please select a valid location.",
            },
          ];
        }

        // Default location errors
        if (message.includes("No default location found")) {
          return [
            {
              field: "locationId",
              message: "No default location found. Please create a location first or select a location for this stock.",
            },
          ];
        }

        // GTIN / NDC / UDI uniqueness
        if (message.includes("Product with GTIN")) {
          return [
            {
              field: "gtin",
              message:
                "This GTIN is already linked to another product. Reuse that product instead of creating a duplicate.",
            },
          ];
        }
        if (message.includes("Product with NDC")) {
          return [
            {
              field: "ndc",
              message:
                "This NDC is already linked to another product. Reuse that product instead of creating a duplicate.",
            },
          ];
        }
        if (message.includes("Product with UDI")) {
          return [
            {
              field: "udi",
              message:
                "This UDI is already linked to another product. Reuse that product instead of creating a duplicate.",
            },
          ];
        }

        // Validation failed - try to extract more details
        if (message.toLowerCase().includes("validation failed") || message.toLowerCase().includes("validation error")) {
          // Check if there are additional error details
          if (responseData?.errors && typeof responseData.errors === "object") {
            Object.entries(responseData.errors).forEach(([field, messages]) => {
              const fieldMessages = Array.isArray(messages) ? messages : [messages];
              fieldMessages.forEach((msg: any) => {
                if (typeof msg === "string") {
                  const fieldMapping: Record<string, string> = {
                    sku: "sku",
                    name: "name",
                    category: "category",
                    unit: "unit",
                    unitPrice: "unitPrice",
                    stockQuantity: "stockQuantity",
                    locationId: "locationId",
                    minStockLevel: "minStockLevel",
                    maxStockLevel: "maxStockLevel",
                  };
                  const formField = fieldMapping[field] || field;
                  errors.push({ field: formField, message: msg });
                }
              });
            });
            if (errors.length > 0) return errors;
          }
          
          // Generic validation failed message
          return [{ 
            field: "general", 
            message: "Validation failed. Please check all required fields are filled correctly." 
          }];
        }

        // Fallback to general error from backend
        return [{ field: "general", message }];
      }
    }

    // Non-Axios or unknown error
    const error = err instanceof Error ? err : new Error("Failed to save item");
    return [{ field: "general", message: error.message }];
  };

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateItemData) => itemService.createItem(data),
    onSuccess: (response) => {
      if (response.data) {
        // Invalidate items list
        queryClient.invalidateQueries({ queryKey: ["items"] });
        // Set the new item in cache
        queryClient.setQueryData(["items", response.data.id], response.data);
        onSuccess?.(response.data);
        // Check if we should return to setup wizard
        const urlParams = new URLSearchParams(window.location.search);
        const returnTo = urlParams.get("returnTo");
        
        if (returnTo) {
          // Return to setup wizard
          window.location.href = returnTo;
        } else {
          // Navigate to item details page
          router.push(`/items/${response.data.id}`);
        }
      }
    },
    onError: (err) => {
      const fieldErrors = mapCreateErrorToFormErrors(err);
      setErrors(fieldErrors);
      const firstErrorMessage = fieldErrors[0]?.message ?? "Failed to create item";
      
      // Show toast notification
      if (fieldErrors.length > 0) {
        if (fieldErrors.length === 1) {
          toast.error(firstErrorMessage);
        } else {
          toast.error(`Validation failed: ${fieldErrors.length} errors found. Please check the form.`);
        }
      }
      
      onError?.(new Error(firstErrorMessage));
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: Partial<UpdateItemData>) => {
      if (!itemId) throw new Error("Item ID is required for update");
      return itemService.updateItem(itemId, data);
    },
    onSuccess: (response) => {
      if (response.data) {
        // Update cache with new data
        queryClient.setQueryData(["items", itemId], response.data);
        // Invalidate items list
        queryClient.invalidateQueries({ queryKey: ["items"] });
        onSuccess?.(response.data);
        
        // Check if we should return to setup wizard
        const urlParams = new URLSearchParams(window.location.search);
        const returnTo = urlParams.get("returnTo");
        
        if (returnTo) {
          // Return to setup wizard
          window.location.href = returnTo;
        } else {
          // Navigate to item details page
          router.push(`/items/${itemId}`);
        }
      }
    },
    onError: (err) => {
      const fieldErrors = mapCreateErrorToFormErrors(err);
      setErrors(fieldErrors);
      const firstErrorMessage = fieldErrors[0]?.message ?? "Failed to update item";
      
      // Show toast notification
      if (fieldErrors.length > 0) {
        if (fieldErrors.length === 1) {
          toast.error(firstErrorMessage);
        } else {
          toast.error(`Validation failed: ${fieldErrors.length} errors found. Please check the form.`);
        }
      }
      
      onError?.(new Error(firstErrorMessage));
    },
  });

  const isLoading = isLoadingItem;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const setValue = useCallback((field: keyof ItemFormValues, value: string | boolean) => {
    setValuesState((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field when user types
    setErrors((prev) => prev.filter((e) => e.field !== field));
  }, []);

  const setValues = useCallback((newValues: Partial<ItemFormValues>) => {
    setValuesState((prev) => ({ ...prev, ...newValues }));
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: FormError[] = [];

    // Validate required fields
    (Object.keys(values) as Array<keyof ItemFormValues>).forEach((field) => {
      const value = values[field];
      // Skip boolean fields
      if (typeof value === "boolean") return;
      const error = validateField(field, value);
      if (error) {
        newErrors.push({ field, message: error });
      }
    });

    // Conditional validation
    if (values.sellable && !values.sellingPrice.trim()) {
      newErrors.push({ field: "sellingPrice", message: "Selling price is required when item is sellable" });
    }
    if (values.purchasable && !values.costPrice.trim()) {
      newErrors.push({ field: "costPrice", message: "Cost price is required when item is purchasable" });
    }
    
    // Validate location when stock quantity > 0
    const stockQuantity = parseInt(values.stockQuantity) || 0;
    if (values.trackInventory && stockQuantity > 0 && !values.locationId.trim()) {
      newErrors.push({ 
        field: "locationId", 
        message: "Location is required when setting initial stock quantity" 
      });
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  }, [values]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      if (!validate()) {
        return;
      }

      setErrors([]);

      // Get reference data to find IDs
      const { referenceDataService } = await import("@/services/referenceDataService");
      const [categories, brands, manufacturers, units] = await Promise.all([
        referenceDataService.getCategories().catch(() => []),
        referenceDataService.getBrands().catch(() => []),
        referenceDataService.getManufacturers().catch(() => []),
        referenceDataService.getUnits().catch(() => []),
      ]);

      // Map category name to enum
      const mapCategoryToEnum = (categoryName: string): string => {
        const mapping: Record<string, string> = {
          "Medication": "MEDICATION",
          "Medical Device": "MEDICAL_DEVICE",
          "Consumable": "CONSUMABLE",
          "Equipment": "EQUIPMENT",
          "Supply": "SUPPLY",
          "Diagnostic": "MEDICAL_DEVICE",
          "Surgical": "EQUIPMENT",
          "Personal Protective Equipment": "SUPPLY",
          "Laboratory": "EQUIPMENT",
          "Emergency": "SUPPLY",
        };
        return mapping[categoryName] || "OTHER";
      };

      // Find IDs from reference data
      const selectedCategory = categories.find((c) => {
        const enumValue = mapCategoryToEnum(c.name);
        return enumValue === values.category;
      });
      
      const selectedBrand = values.brand ? brands.find((b) => b.name === values.brand) : null;
      const selectedManufacturer = values.manufacturer ? manufacturers.find((m) => m.name === values.manufacturer) : null;
      const selectedUnit = units.find((u) => u.code === values.unit || u.name === values.unit);

      // Convert form values to API format
      // Note: Backend currently supports limited fields, mapping enhanced form to current API
      const baseData = {
        name: values.name.trim(),
        description: values.description.trim() || undefined,
        category: values.category,
        categoryId: selectedCategory?.id, // Use Category entity relation
        unit: values.unit.trim(),
        unitOfMeasureId: selectedUnit?.id, // Use UnitOfMeasure entity relation
        // Use sellingPrice if sellable, otherwise use costPrice
        unitPrice: values.sellable && values.sellingPrice
          ? parseFloat(values.sellingPrice)
          : values.costPrice
          ? parseFloat(values.costPrice)
          : 0,
        stockQuantity: parseInt(values.stockQuantity) || 0,
        locationId: values.locationId.trim() || undefined, // Include locationId for stock assignment
        minStockLevel: parseInt(values.reorderPoint) || parseInt(values.minStockLevel) || 0,
        maxStockLevel: values.maxStockLevel
          ? parseInt(values.maxStockLevel)
          : undefined,
        expiryDate: values.expiryDate || undefined,
        batchNumber: values.batchNumber.trim() || undefined,
        manufacturer: values.manufacturer.trim() || undefined, // Legacy field
        manufacturerId: selectedManufacturer?.id, // Use Manufacturer entity relation
        brandId: selectedBrand?.id, // Use Brand entity relation
        status: values.status,
        // Account IDs (values are already account IDs from dropdowns)
        salesAccountId: values.salesAccount.trim() || undefined,
        purchaseAccountId: values.purchaseAccount.trim() || undefined,
        inventoryAccountId: values.inventoryAccount.trim() || undefined,
        // Map valuationMethod to costingMethod (backend expects costingMethod)
        costingMethod: values.valuationMethod === "AVERAGE" 
          ? "WEIGHTED_AVERAGE" 
          : (values.valuationMethod as any) || undefined,
      };

      if (itemId) {
        // Update existing item - don't include SKU in updates (it's immutable)
        const updateData: Partial<UpdateItemData> = baseData;
        await updateMutation.mutateAsync(updateData);
      } else {
        // Create new item - SKU is required for creation
        const createData: CreateItemData = {
          ...baseData,
          sku: values.sku.trim(),
        };
        await createMutation.mutateAsync(createData);
      }
    },
    [values, itemId, validate, createMutation, updateMutation]
  );

  const reset = useCallback(() => {
    setValuesState({ ...defaultValues, ...initialValues });
    setErrors([]);
  }, [initialValues]);

  const hasErrors = errors.length > 0;

  return {
    values,
    errors,
    isSubmitting,
    isLoading,
    setValue,
    setValues,
    validate,
    handleSubmit,
    reset,
    hasErrors,
  };
}

