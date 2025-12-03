/**
 * useReceiveForm Hook
 * Enterprise-grade hook for purchase receive form logic
 * Handles both PO-based and direct receive modes with proper validation
 */

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { receiveService, type CreateReceiveData } from "@/services/receiveService";
import { orderService, type Order } from "@/services/orderService";
import { supplierService } from "@/services/supplierService";
import { itemService } from "@/services/itemService";
import { useLocations, useDefaultLocation } from "@/features/locations/hooks/useLocations";
import type { Item } from "@/features/items/types/item";
import { toast } from "sonner";

export type ReceiveMode = "po_based" | "direct";

export interface ReceiveItemLotForm {
  clientId: string;
  lotNumber: string;
  expiryDate: string;
  quantity: number;
  manufacturerLotNumber: string;
  serialNumbersInput: string;
}

export interface ReceiveItemForm {
  orderItemId: string;
  productId: string;
  productName: string;
  quantityOrdered: number;
  quantityReceived: number;
  quantityInTransit: number;
  quantityToReceive: number;
  unitPrice: number;
  locationId?: string;
  lots: ReceiveItemLotForm[];
}

export interface UseReceiveFormOptions {
  receiveId?: string;
  initialProductId?: string; // Pre-fill product when coming from item inventory page
  initialOrderId?: string; // Pre-fill order when coming from purchase order
  onSuccess?: () => void;
  onCancel?: () => void;
  returnTo?: string;
}

export interface UseReceiveFormReturn {
  // Form state
  mode: ReceiveMode;
  setMode: (mode: ReceiveMode) => void;
  formData: {
    orderId: string;
    receiveDate: string;
    locationId: string;
    notes: string;
  };
  setFormData: React.Dispatch<React.SetStateAction<{
    orderId: string;
    receiveDate: string;
    locationId: string;
    notes: string;
  }>>;
  items: ReceiveItemForm[];
  setItems: React.Dispatch<React.SetStateAction<ReceiveItemForm[]>>;
  selectedSupplierId: string;
  setSelectedSupplierId: (id: string) => void;

  // Data
  suppliers: any[];
  orders: Order[];
  locations: any[];
  defaultLocation: any;
  selectedOrder: Order | null;
  isLoadingSuppliers: boolean;
  isLoadingOrders: boolean;
  isLoadingLocations: boolean;
  isLoadingOrder: boolean;
  isLoadingReceive: boolean;

  // Validation
  errors: Record<string, string>;
  validate: () => { isValid: boolean; errors: Record<string, string>; firstErrorKey: string | null };

  // Actions
  handleSubmit: (e: React.FormEvent) => Promise<void>;
  handleItemQuantityChange: (index: number, quantity: number) => void;
  handleItemCostChange: (index: number, cost: number) => void;
  handleItemLocationChange: (index: number, locationId: string) => void;
  handleAddItem: () => void;
  handleRemoveItem: (index: number) => void;
  handleAddLot: (itemIndex: number) => void;
  handleRemoveLot: (itemIndex: number, lotIndex: number) => void;
  handleLotFieldChange: (
    itemIndex: number,
    lotIndex: number,
    field: keyof ReceiveItemLotForm,
    value: string | number
  ) => void;

  // Status
  isSubmitting: boolean;
  isLoading: boolean;
  
  // Pre-filled product data
  initialProduct: Item | null;
}

const generateClientId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `lot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

/**
 * Generate a lot number based on date pattern
 * Format: LOT-YYYYMMDD-XXX (where XXX is sequence number)
 */
const generateLotNumber = (sequence = 1): string => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const seqStr = String(sequence).padStart(3, "0");
  return `LOT-${dateStr}-${seqStr}`;
};

const createEmptyLot = (quantity = 0, lotSequence = 1): ReceiveItemLotForm => ({
  clientId: generateClientId(),
  lotNumber: generateLotNumber(lotSequence), // Auto-generate lot number
  expiryDate: "",
  quantity,
  manufacturerLotNumber: "",
  serialNumbersInput: "",
});

/**
 * Custom hook for purchase receive form
 * Handles both PO-based and direct receive modes
 */
export function useReceiveForm(options: UseReceiveFormOptions = {}): UseReceiveFormReturn {
  const { receiveId, initialProductId, initialOrderId, onSuccess, onCancel, returnTo } = options;
  const router = useRouter();
  const queryClient = useQueryClient();
  
  // Determine redirect target: if coming from purchase order, go back there; otherwise to receive detail
  const getRedirectTarget = (receiveId: string) => {
    if (returnTo) return returnTo;
    if (initialOrderId) return `/purchases/orders/${initialOrderId}`;
    return `/purchases/receives/${receiveId}`;
  };

  // Mode state - switch to direct mode if initialProductId is provided
  // But if initialOrderId is provided, stay in PO mode
  const [mode, setMode] = useState<ReceiveMode>(
    initialProductId && !initialOrderId ? "direct" : "po_based"
  );

  // Form state - initialize orderId if provided
  const [formData, setFormData] = useState({
    orderId: initialOrderId || "",
    receiveDate: new Date().toISOString().split("T")[0],
    locationId: "",
    notes: "",
  });

  const [items, setItems] = useState<ReceiveItemForm[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Track if we've initialized from initialOrderId to prevent re-initialization
  const hasInitializedFromOrder = useRef(false);

  // Fetch locations
  const {
    locations,
    isLoading: isLoadingLocations,
  } = useLocations({
    autoFetch: true,
    initialParams: { limit: 100, isActive: true },
  });

  const { data: defaultLocation, isLoading: isLoadingDefaultLocation } = useDefaultLocation();

  // Auto-select default location
  useEffect(() => {
    if (!formData.locationId && defaultLocation?.id) {
      setFormData((prev) => ({ ...prev, locationId: defaultLocation.id }));
    }
  }, [defaultLocation, formData.locationId]);

  // Fetch and pre-fill product when initialProductId is provided
  const { data: initialProduct } = useQuery({
    queryKey: ["items", initialProductId],
    queryFn: async () => {
      if (!initialProductId) return null;
      const response = await itemService.getItemById(initialProductId);
      return response.data;
    },
    enabled: !!initialProductId && mode === "direct" && items.length === 0,
    staleTime: 5 * 60 * 1000,
  });

  // Pre-fill product when initialProductId is provided
  useEffect(() => {
    if (initialProduct && mode === "direct" && !receiveId && items.length === 0) {
      // Only initialize if items array is empty
      setItems([
        {
          orderItemId: "",
          productId: initialProduct.id,
          productName: initialProduct.name,
          quantityOrdered: 0,
          quantityReceived: 0,
          quantityInTransit: 0,
          quantityToReceive: 1, // Default to 1, user can change
          unitPrice: Number(initialProduct.unitPrice) || 0,
          lots: [createEmptyLot(1, 1)], // Auto-generate first lot with sequence 1
        },
      ]);
    }
  }, [initialProduct?.id, mode, receiveId]); // Use initialProduct.id to avoid re-running when product object changes

  // Fetch suppliers
  const { data: suppliersResponse, isLoading: isLoadingSuppliers } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => supplierService.getSuppliers({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  const suppliers = useMemo(() => {
    if (!suppliersResponse) return [];
    if ("items" in suppliersResponse) {
      return suppliersResponse.items;
    }
    return [];
  }, [suppliersResponse]);

  // Fetch orders (filtered by supplier if selected, only for PO mode)
  const { data: ordersResponse, isLoading: isLoadingOrders } = useQuery({
    queryKey: ["orders", selectedSupplierId],
    queryFn: async () => {
      const params = selectedSupplierId ? { supplierId: selectedSupplierId, limit: 100 } : { limit: 100 };
      return await orderService.getOrders(params);
    },
    enabled: mode === "po_based",
    staleTime: 2 * 60 * 1000,
  });

  const orders = useMemo(() => {
    if (!ordersResponse) return [];
    if ("items" in ordersResponse) {
      return ordersResponse.items;
    }
    return [];
  }, [ordersResponse]);

  // Fetch selected order details (only for PO mode)
  // Also fetch if initialOrderId is provided (to get supplier info)
  const orderIdToFetch = formData.orderId || initialOrderId;
  const { data: selectedOrder, isLoading: isLoadingOrder } = useQuery({
    queryKey: ["orders", orderIdToFetch],
    queryFn: async () => {
      if (!orderIdToFetch) return null;
      return await orderService.getOrderById(orderIdToFetch);
    },
    enabled: mode === "po_based" && !!orderIdToFetch,
    staleTime: 2 * 60 * 1000,
  });

  // When order is loaded and we have initialOrderId, set the formData.orderId and supplier
  const selectedOrderId = selectedOrder?.id;
  const selectedOrderSupplierId = selectedOrder?.supplierId;
  
  useEffect(() => {
    if (initialOrderId && selectedOrder && !hasInitializedFromOrder.current) {
      // Set orderId if not already set
      setFormData((prev) => {
        if (!prev.orderId) {
          return { ...prev, orderId: initialOrderId };
        }
        return prev;
      });
      // Set supplier from order
      if (selectedOrderSupplierId) {
        setSelectedSupplierId((prev) => prev || selectedOrderSupplierId);
      }
      hasInitializedFromOrder.current = true;
    }
  }, [initialOrderId, selectedOrderId, selectedOrderSupplierId]);

  // Load receive data if editing
  const { data: receive, isLoading: isLoadingReceive } = useQuery({
    queryKey: ["purchase-receive", receiveId],
    queryFn: async () => {
      if (!receiveId) return null;
      return await receiveService.getReceiveById(receiveId);
    },
    enabled: !!receiveId,
    staleTime: 5 * 60 * 1000,
  });

  // Populate items when order is selected (PO mode)
  useEffect(() => {
    if (mode === "po_based" && selectedOrder && items.length === 0) {
      const orderItems: ReceiveItemForm[] = selectedOrder.items.map((item) => ({
        orderItemId: item.id || "",
        productId: item.productId,
        productName: item.product?.name || "",
        quantityOrdered: item.quantity || 0,
        quantityReceived: 0,
        quantityInTransit: 0,
        quantityToReceive: item.quantity || 0,
        unitPrice: item.unitPrice || 0,
        locationId: formData.locationId || "",
        lots: item.quantity ? [createEmptyLot(item.quantity, 1)] : [], // Auto-generate lot for PO items
      }));
      setItems(orderItems);
    }
  }, [mode, selectedOrder, items.length, formData.locationId]);

  // Update supplier when order changes (PO mode)
  useEffect(() => {
    if (mode === "po_based" && selectedOrder) {
      setSelectedSupplierId(selectedOrder.supplierId);
    }
  }, [mode, selectedOrder]);

  // Ensure items inherit receive location if they don't have a specific one
  useEffect(() => {
    if (!formData.locationId) return;
    setItems((prev) =>
      prev.map((item) =>
        item.locationId ? item : { ...item, locationId: formData.locationId }
      )
    );
  }, [formData.locationId]);

  // Validation function
  const validate = useCallback((): { isValid: boolean; errors: Record<string, string>; firstErrorKey: string | null } => {
    const newErrors: Record<string, string> = {};
    let firstErrorKey: string | null = null;

    const registerError = (key: string, message: string) => {
      if (!(key in newErrors)) {
        newErrors[key] = message;
        if (!firstErrorKey) {
          firstErrorKey = key;
        }
      }
    };

    // Mode-specific validation
    if (mode === "po_based") {
      if (!formData.orderId) {
        registerError("orderId", "Purchase Order is required");
      }
    }

    if (!formData.receiveDate) {
      registerError("receiveDate", "Receive date is required");
    }

    if (!formData.locationId) {
      registerError("locationId", "Receive location is required");
    }

    if (items.length === 0) {
      registerError("items", "At least one item is required");
    }

    items.forEach((item, index) => {
      if (mode === "direct") {
        if (!item.productId) {
          registerError(`item-${index}-productId`, "Product is required");
        }
      }

      if (item.quantityToReceive <= 0) {
        registerError(`item-${index}-quantity`, "Quantity to receive must be greater than 0");
      }

      if (!item.unitPrice || item.unitPrice <= 0) {
        registerError(`item-${index}-unitPrice`, "Unit cost must be greater than 0");
      }

      if (mode === "po_based") {
        const remaining = (item.quantityOrdered || 0) - (item.quantityReceived || 0);
        if (item.quantityToReceive > remaining) {
          registerError(
            `item-${index}-quantity`,
            `Cannot receive more than ordered (${remaining} remaining)`
          );
        }
      }

      if (!item.locationId && !formData.locationId) {
        registerError(`item-${index}-location`, "Location is required for this item");
      }

      const totalLotQuantity = item.lots.reduce((sum, lot) => sum + (lot.quantity || 0), 0);
      if (item.quantityToReceive > 0 && item.lots.length === 0) {
        registerError(`item-${index}-lots`, "Add at least one lot for this item");
      } else if (item.quantityToReceive !== totalLotQuantity) {
        registerError(
          `item-${index}-lots`,
          `Lot quantities (${totalLotQuantity}) must equal quantity to receive (${item.quantityToReceive})`
        );
      }

      item.lots.forEach((lot, lotIndex) => {
        if (!lot.lotNumber.trim()) {
          registerError(`item-${index}-lot-${lotIndex}-lotNumber`, "Lot number is required");
        }
        if (lot.quantity <= 0) {
          registerError(`item-${index}-lot-${lotIndex}-quantity`, "Lot quantity must be greater than 0");
        }
      });
    });

    return {
      isValid: Object.keys(newErrors).length === 0,
      errors: newErrors,
      firstErrorKey,
    };
  }, [mode, formData, items]);

  // Create receive mutation
  const createMutation = useMutation({
    mutationFn: async (data: CreateReceiveData) => {
      return await receiveService.createReceive(data);
    },
    onSuccess: (data) => {
      toast.success("Purchase receive saved successfully");
      queryClient.invalidateQueries({ queryKey: ["purchase-receives"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });

      if (onSuccess) {
        onSuccess();
      } else {
        // Redirect: if from order, go back to order; otherwise to receive detail
        router.push(getRedirectTarget(data.id));
      }
    },
    onError: (error: any) => {
      const errorMessage =
        error?.response?.data?.message || error?.message || "Failed to create receive";
      setErrors({ submit: errorMessage });
      toast.error("Unable to save receive", {
        description: errorMessage,
      });
    },
  });

  // Submit handler
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const validationResult = validate();
      setErrors(validationResult.errors);

      if (!validationResult.isValid) {
        toast.error("Please resolve the highlighted fields", {
          description: validationResult.firstErrorKey
            ? validationResult.errors[validationResult.firstErrorKey]
            : undefined,
        });
        return;
      }

      const receiveData: CreateReceiveData = {
        orderId: mode === "po_based" ? formData.orderId : undefined,
        locationId: formData.locationId,
        receiveDate: formData.receiveDate,
        items: items.map((item) => ({
          orderItemId: mode === "po_based" ? item.orderItemId : undefined,
          productId: mode === "direct" ? item.productId : undefined,
          quantityReceived: item.quantityToReceive,
          locationId: item.locationId || formData.locationId,
          unitPrice: item.unitPrice,
          unitCost: item.unitPrice,
          lots:
            item.lots.length > 0
              ? item.lots.map((lot) => {
                  const serials = lot.serialNumbersInput
                    ? lot.serialNumbersInput
                        .split(",")
                        .map((serial) => serial.trim())
                        .filter(Boolean)
                    : undefined;
                  return {
                    lotNumber: lot.lotNumber.trim(),
                    expiryDate: lot.expiryDate || undefined,
                    quantity: lot.quantity,
                    manufacturerLotNumber: lot.manufacturerLotNumber?.trim() || undefined,
                    serialNumbers: serials && serials.length > 0 ? serials : undefined,
                  };
                })
              : undefined,
        })),
        notes: formData.notes.trim() || undefined,
      };

      await createMutation.mutateAsync(receiveData);
    },
    [mode, formData, items, validate, createMutation, onSuccess, returnTo, router]
  );

  // Item handlers
  const handleItemQuantityChange = useCallback((index: number, quantity: number) => {
    setItems((prev) => {
      const newItems = [...prev];
      const item = { ...newItems[index] };
      
      // Ensure quantity is at least 0
      const validQuantity = Math.max(0, quantity);
      
      if (mode === "po_based") {
        const maxReceivable = Math.max(0, (item.quantityOrdered || 0) - (item.quantityReceived || 0));
        const clampedQuantity = Math.max(0, Math.min(validQuantity, maxReceivable));
        item.quantityToReceive = clampedQuantity;
      } else {
        // For direct mode, allow any positive quantity
        item.quantityToReceive = validQuantity;
      }

      // Update lots based on new quantity
      if (item.quantityToReceive > 0) {
        if (item.lots.length === 0) {
          // Create first lot with the full quantity
          item.lots = [createEmptyLot(item.quantityToReceive, 1)];
        } else if (item.lots.length === 1) {
          // Update the single lot's quantity
          item.lots[0] = { ...item.lots[0], quantity: item.quantityToReceive };
        } else {
          // Multiple lots: adjust the last lot to match the difference
          const totalLotQty = item.lots.reduce((sum, lot) => sum + (lot.quantity || 0), 0);
          const diff = item.quantityToReceive - totalLotQty;
          const lastIndex = item.lots.length - 1;
          item.lots[lastIndex] = {
            ...item.lots[lastIndex],
            quantity: Math.max(0, item.lots[lastIndex].quantity + diff),
          };
        }
      } else {
        // Quantity is 0, clear lots
        item.lots = [];
      }

      newItems[index] = item;
      return newItems;
    });
  }, [mode]);

  const handleItemCostChange = useCallback((index: number, cost: number) => {
    setItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index] };
      item.unitPrice = Math.max(0, cost);
      updated[index] = item;
      return updated;
    });
  }, []);

  const handleItemLocationChange = useCallback((index: number, locationId: string) => {
    setItems((prev) => {
      const updated = [...prev];
      // Empty string means "use default location", so set to undefined
      updated[index] = { ...updated[index], locationId: locationId || undefined };
      return updated;
    });
  }, []);

  const handleAddItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        orderItemId: "",
        productId: "",
        productName: "",
        quantityOrdered: 0,
        quantityReceived: 0,
        quantityInTransit: 0,
        quantityToReceive: 0,
        unitPrice: 0,
        locationId: formData.locationId || "",
        lots: [],
      },
    ]);
  }, [formData.locationId]);

  const handleRemoveItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleAddLot = useCallback((itemIndex: number) => {
    setItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[itemIndex] };
      const totalAllocated = item.lots.reduce((sum, lot) => sum + (lot.quantity || 0), 0);
      const remaining = Math.max(item.quantityToReceive - totalAllocated, 0);
      // Generate lot number with sequence based on existing lots
      const lotSequence = item.lots.length + 1;
      const newLot = createEmptyLot(remaining || 0, lotSequence);
      item.lots = [...item.lots, newLot];
      updated[itemIndex] = item;
      return updated;
    });
    
    // Return the new lot's clientId for auto-focus
    return itemIndex;
  }, []);

  const handleRemoveLot = useCallback((itemIndex: number, lotIndex: number) => {
    setItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[itemIndex] };
      item.lots = item.lots.filter((_, idx) => idx !== lotIndex);
      updated[itemIndex] = item;
      return updated;
    });
  }, []);

  const handleLotFieldChange = useCallback(
    (
      itemIndex: number,
      lotIndex: number,
      field: keyof ReceiveItemLotForm,
      value: string | number
    ) => {
      setItems((prev) => {
        const updated = [...prev];
        const item = { ...updated[itemIndex] };
        const lot = { ...item.lots[lotIndex] };
        (lot as any)[field] = value;
        item.lots[lotIndex] = lot;
        updated[itemIndex] = item;
        return updated;
      });
    },
    []
  );

  return {
    // Form state
    mode,
    setMode,
    formData,
    setFormData,
    items,
    setItems,
    selectedSupplierId,
    setSelectedSupplierId,

    // Data
    suppliers,
    orders,
    locations,
    defaultLocation: defaultLocation || null,
    selectedOrder: selectedOrder || null,
    isLoadingSuppliers,
    isLoadingOrders,
    isLoadingLocations: isLoadingLocations || isLoadingDefaultLocation,
    isLoadingOrder,
    isLoadingReceive,
    initialProduct: initialProduct || null,

    // Validation
    errors,
    validate,

    // Actions
    handleSubmit,
    handleItemQuantityChange,
    handleItemCostChange,
    handleItemLocationChange,
    handleAddItem,
    handleRemoveItem,
    handleAddLot,
    handleRemoveLot,
    handleLotFieldChange,

    // Status
    isSubmitting: createMutation.isPending,
    isLoading: isLoadingReceive,
  };
}

