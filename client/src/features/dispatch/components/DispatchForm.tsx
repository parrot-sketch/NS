/**
 * Dispatch Form Component
 * Form for creating/editing dispatches
 */

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X, Trash2 } from "lucide-react";
import { dispatchService, type CreateDispatchData } from "@/services/dispatchService";
import { salesOrderService } from "@/services/salesOrderService";
import { locationService, type Location } from "@/services/locationService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface DispatchFormProps {
  dispatchId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const DISPATCH_STATUSES = [
  { value: "PREPARING", label: "Preparing" },
  { value: "PACKED", label: "Packed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "IN_TRANSIT", label: "In Transit" },
  { value: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "FAILED", label: "Failed" },
  { value: "RETURNED", label: "Returned" },
];

const SHIPPING_METHODS = [
  { value: "Standard", label: "Standard" },
  { value: "Express", label: "Express" },
  { value: "Overnight", label: "Overnight" },
  { value: "Ground", label: "Ground" },
  { value: "Air", label: "Air" },
];

interface DispatchItemForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  description?: string;
}

export default function DispatchForm({ dispatchId, onSuccess, onCancel }: DispatchFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const salesOrderIdParam = searchParams.get("salesOrderId");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    salesOrderId: string;
    sourceLocationId: string;
    status: string;
    dispatchDate: string;
    shippedDate: string;
    carrier: string;
    trackingNumber: string;
    shippingMethod: string;
    shippingCost: number;
    deliveryContact: string;
    deliveryPhone: string;
    notes: string;
    internalNotes: string;
  }>({
    salesOrderId: salesOrderIdParam || "",
    sourceLocationId: "",
    status: "PREPARING",
    dispatchDate: new Date().toISOString().split("T")[0],
    shippedDate: "",
    carrier: "",
    trackingNumber: "",
    shippingMethod: "",
    shippingCost: 0,
    deliveryContact: "",
    deliveryPhone: "",
    notes: "",
    internalNotes: "",
  });

  const [items, setItems] = useState<DispatchItemForm[]>([]);
  const [deliveryAddress, setDeliveryAddress] = useState<Record<string, any>>({});

  // Fetch dispatches to exclude sales orders that already have dispatches
  const { data: dispatchesResponse } = useQuery({
    queryKey: ["dispatches", "exclude-list"],
    queryFn: () => dispatchService.getDispatches({ limit: 1000 }), // Get all to check which SOs have dispatches
    staleTime: 2 * 60 * 1000,
  });

  // Get list of sales order IDs that already have dispatches
  const salesOrderIdsWithDispatches = useMemo(() => {
    if (!dispatchesResponse?.items) return new Set<string>();
    return new Set(dispatchesResponse.items.map((d: any) => d.salesOrderId).filter(Boolean));
  }, [dispatchesResponse]);

  // Fetch sales orders eligible for dispatch
  // Query with status filter for DRAFT, CONFIRMED, and IN_PROGRESS orders
  // DRAFT orders will be auto-confirmed when dispatch is created
  const { data: salesOrdersResponse, isLoading: isLoadingSalesOrders } = useQuery({
    queryKey: ["sales-orders", "dispatch-eligible"],
    queryFn: async () => {
      // Fetch DRAFT orders (will auto-confirm on dispatch)
      const draftResponse = await salesOrderService.getSalesOrders({ 
        status: "DRAFT" as any, 
        limit: 100 
      });
      // Fetch CONFIRMED orders
      const confirmedResponse = await salesOrderService.getSalesOrders({ 
        status: "CONFIRMED" as any, 
        limit: 100 
      });
      // Fetch IN_PROGRESS orders
      const inProgressResponse = await salesOrderService.getSalesOrders({ 
        status: "IN_PROGRESS" as any, 
        limit: 100 
      });
      
      // Combine and deduplicate
      const allOrders = [
        ...(draftResponse.items || []),
        ...(confirmedResponse.items || []),
        ...(inProgressResponse.items || [])
      ];
      const uniqueOrders = Array.from(
        new Map(allOrders.map((so: any) => [so.id, so])).values()
      );
      
      return {
        items: uniqueOrders,
        total: uniqueOrders.length,
        page: 1,
        limit: 300,
        totalPages: 1,
      };
    },
    staleTime: 2 * 60 * 1000,
  });

  const { data: locationsResponse, isLoading: isLoadingLocations } = useQuery({
    queryKey: ["locations", "dispatch-select"],
    queryFn: () => locationService.getAll({ limit: 100, isActive: true }),
    staleTime: 5 * 60 * 1000,
  });

  const salesOrders = useMemo(() => {
    if (!salesOrdersResponse || !("items" in salesOrdersResponse)) return [];

    const allOrders = salesOrdersResponse.items;
    
    // Filter for eligible statuses and exclude orders that already have dispatches
    // Allow DRAFT orders (will auto-confirm), CONFIRMED, and IN_PROGRESS
    const eligibleOrders = allOrders.filter((so: any) => {
      const hasValidStatus = ["DRAFT", "CONFIRMED", "IN_PROGRESS"].includes(so.status);
      const hasNoDispatch = !salesOrderIdsWithDispatches.has(so.id);
      return hasValidStatus && hasNoDispatch;
    });
    
    // If we have a salesOrderId from URL, make sure it's included even if not eligible
    if (salesOrderIdParam) {
      const selectedOrder = allOrders.find((so: any) => so.id === salesOrderIdParam);
      if (selectedOrder && !eligibleOrders.find((so: any) => so.id === salesOrderIdParam)) {
        // Include the selected order even if it's not in the eligible list
        return [selectedOrder, ...eligibleOrders];
      }
    }
    
    return eligibleOrders;
  }, [salesOrdersResponse, salesOrderIdParam, salesOrderIdsWithDispatches]);

  const locations = useMemo<Location[]>(() => {
    if (!locationsResponse) return [];
    if (Array.isArray((locationsResponse as any).data)) {
      return (locationsResponse as any).data as Location[];
    }
    if (Array.isArray((locationsResponse as any).items)) {
      return (locationsResponse as any).items as Location[];
    }
    const maybeArray = locationsResponse as unknown;
    if (Array.isArray(maybeArray)) {
      return maybeArray as Location[];
    }
    return [];
  }, [locationsResponse]);

  // Load sales order when selected (including from URL param)
  const { data: selectedSalesOrder } = useQuery({
    queryKey: ["sales-orders", formData.salesOrderId || salesOrderIdParam],
    queryFn: async () => {
      const orderId = formData.salesOrderId || salesOrderIdParam;
      if (!orderId) return null;
      return await salesOrderService.getSalesOrderById(orderId);
    },
    enabled: !!(formData.salesOrderId || salesOrderIdParam),
    staleTime: 5 * 60 * 1000,
  });

  // Pre-fill items from sales order (including when loaded from URL param)
  useEffect(() => {
    if (selectedSalesOrder && !dispatchId && items.length === 0) {
      // Ensure formData.salesOrderId is set if we have it from URL param
      if (salesOrderIdParam && !formData.salesOrderId) {
        setFormData((prev) => ({ ...prev, salesOrderId: salesOrderIdParam }));
      }
      setItems(
        selectedSalesOrder.items.map((item: any) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          description: item.description || "",
        }))
      );

      // Pre-fill delivery address from customer
      if (selectedSalesOrder.customer) {
        const customer = selectedSalesOrder.customer as any;
        if (Array.isArray(customer?.addresses) && customer.addresses.length > 0) {
          const primaryAddress = customer.addresses[0];
          setDeliveryAddress({
            street: primaryAddress.street || "",
            city: primaryAddress.city || "",
            state: primaryAddress.state || "",
            zipCode: primaryAddress.zipCode || "",
            country: primaryAddress.country || "",
          });
          setFormData((prev) => ({
            ...prev,
            deliveryContact: customer.displayName || customer.companyName || "",
            deliveryPhone: customer.phone || "",
          }));
        }
      }
    }
  }, [selectedSalesOrder, dispatchId, items.length]);

  useEffect(() => {
    if (!selectedSalesOrder || dispatchId) return;
    if (!selectedSalesOrder.fulfillmentLocationId) return;
    setFormData((prev) => {
      if (prev.salesOrderId !== selectedSalesOrder.id) {
        // If sales order hasn't been written to form yet, let handleChange handle it
        return prev;
      }
      if (prev.sourceLocationId) {
        return prev;
      }
      return {
        ...prev,
        sourceLocationId: selectedSalesOrder.fulfillmentLocationId || "",
      };
    });
  }, [selectedSalesOrder, dispatchId]);

  useEffect(() => {
    if (dispatchId) return;
    if (!locations.length) return;
    setFormData((prev) => {
      if (prev.sourceLocationId) return prev;
      const defaultLocation =
        locations.find((loc) => loc.isDefault) || locations[0];
      return {
        ...prev,
        sourceLocationId: defaultLocation?.id || "",
      };
    });
  }, [locations, dispatchId]);

  // Load dispatch data if editing
  const { data: dispatch, isLoading: isLoadingDispatch } = useQuery({
    queryKey: ["dispatch", dispatchId],
    queryFn: async () => {
      if (!dispatchId) return null;
      return await dispatchService.getDispatch(dispatchId);
    },
    enabled: !!dispatchId,
    staleTime: 5 * 60 * 1000,
  });

  // Update form when dispatch loads
  useEffect(() => {
    if (dispatch) {
      setFormData({
        salesOrderId: dispatch.salesOrderId,
        sourceLocationId: dispatch.sourceLocationId || "",
        status: dispatch.status,
        dispatchDate: dispatch.dispatchDate ? dispatch.dispatchDate.split("T")[0] : "",
        shippedDate: dispatch.shippedDate ? dispatch.shippedDate.split("T")[0] : "",
        carrier: dispatch.carrier || "",
        trackingNumber: dispatch.trackingNumber || "",
        shippingMethod: dispatch.shippingMethod || "",
        shippingCost: dispatch.shippingCost || 0,
        deliveryContact: dispatch.deliveryContact || "",
        deliveryPhone: dispatch.deliveryPhone || "",
        notes: dispatch.notes || "",
        internalNotes: dispatch.internalNotes || "",
      });
      setItems(
        dispatch.items.map((item: any) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          description: item.description || "",
        }))
      );
      if (dispatch.deliveryAddress) {
        setDeliveryAddress(dispatch.deliveryAddress);
      }
    }
  }, [dispatch]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateDispatchData) => dispatchService.createDispatch(data),
    onSuccess: (createdDispatch) => {
      if (createdDispatch && createdDispatch.id) {
        queryClient.setQueryData(["dispatch", createdDispatch.id], createdDispatch);
        queryClient.invalidateQueries({ 
          queryKey: ["dispatches"],
          refetchType: "active",
        });
        queryClient.invalidateQueries({ 
          queryKey: ["sales-orders"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/dispatch/${createdDispatch.id}`);
        }
      }
    },
    onError: (error: any) => {
      console.error("Create dispatch error:", error);
      const errorResponse = error?.response?.data;
      if (errorResponse?.message) {
        if (Array.isArray(errorResponse.message)) {
          const validationErrors: Record<string, string> = {};
          errorResponse.message.forEach((err: any) => {
            if (err.property) {
              validationErrors[err.property] = err.constraints
                ? (Object.values(err.constraints)[0] as string)
                : "Invalid value";
            }
          });
          setErrors(validationErrors);
        } else {
          setErrors({ general: errorResponse.message });
        }
      } else {
        setErrors({ general: error?.message || "Failed to create dispatch" });
      }
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: Partial<CreateDispatchData>) => {
      if (!dispatchId) throw new Error("Dispatch ID is required for update");
      return dispatchService.updateDispatch(dispatchId, data);
    },
    onSuccess: (updatedDispatch) => {
      if (updatedDispatch && updatedDispatch.id) {
        queryClient.setQueryData(["dispatch", dispatchId], updatedDispatch);
        queryClient.invalidateQueries({ 
          queryKey: ["dispatches"],
          refetchType: "active",
        });
        queryClient.invalidateQueries({ 
          queryKey: ["sales-orders"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/dispatch/${dispatchId}`);
        }
      }
    },
    onError: (error: any) => {
      console.error("Update dispatch error:", error);
      const errorResponse = error?.response?.data;
      if (errorResponse?.message) {
        if (Array.isArray(errorResponse.message)) {
          const validationErrors: Record<string, string> = {};
          errorResponse.message.forEach((err: any) => {
            if (err.property) {
              validationErrors[err.property] = err.constraints
                ? (Object.values(err.constraints)[0] as string)
                : "Invalid value";
            }
          });
          setErrors(validationErrors);
        } else {
          setErrors({ general: errorResponse.message });
        }
      } else {
        setErrors({ general: error?.message || "Failed to update dispatch" });
      }
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingDispatch;

  const handleChange = useCallback((field: keyof typeof formData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  }, [errors]);

  const handleSalesOrderChange = useCallback((value: string) => {
    setItems([]);
    setFormData((prev) => ({
      ...prev,
      salesOrderId: value,
      sourceLocationId: "",
    }));
    if (errors.salesOrderId || errors.sourceLocationId) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.salesOrderId;
        delete newErrors.sourceLocationId;
        return newErrors;
      });
    }
  }, [errors]);

  const handleItemChange = useCallback((index: number, field: keyof DispatchItemForm, value: any) => {
    setItems((prev) => {
      const newItems = [...prev];
      newItems[index] = {
        ...newItems[index],
        [field]: value,
      };
      return newItems;
    });

    const errorKey = `item_${index}_${field}`;
    if (errors[errorKey]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      });
    }
  }, [errors]);

  const handleAddItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        productId: "",
        quantity: 1,
        unitPrice: 0,
        description: "",
      },
    ]);
  }, []);

  const handleRemoveItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.salesOrderId) {
      newErrors.salesOrderId = "Sales order is required";
    }

    if (!formData.sourceLocationId) {
      newErrors.sourceLocationId = "Source location is required";
    }

    if (items.length === 0) {
      newErrors.items = "At least one item is required";
    }

    items.forEach((item, index) => {
      if (!item.productId) {
        newErrors[`item_${index}_productId`] = "Product is required";
      }
      if (item.quantity <= 0) {
        newErrors[`item_${index}_quantity`] = "Quantity must be greater than 0";
      }
      if (item.unitPrice < 0) {
        newErrors[`item_${index}_unitPrice`] = "Unit price must be 0 or greater";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, items]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const submitData: CreateDispatchData = {
      salesOrderId: formData.salesOrderId,
      sourceLocationId: formData.sourceLocationId,
      status: formData.status,
      dispatchDate: formData.dispatchDate || undefined,
      shippedDate: formData.shippedDate || undefined,
      carrier: formData.carrier || undefined,
      trackingNumber: formData.trackingNumber || undefined,
      shippingMethod: formData.shippingMethod || undefined,
      shippingCost: formData.shippingCost || undefined,
      deliveryAddress: Object.keys(deliveryAddress).length > 0 ? deliveryAddress : undefined,
      deliveryContact: formData.deliveryContact || undefined,
      deliveryPhone: formData.deliveryPhone || undefined,
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        description: item.description,
      })),
      notes: formData.notes || undefined,
      internalNotes: formData.internalNotes || undefined,
    };

    if (dispatchId) {
      updateMutation.mutate(submitData);
    } else {
      createMutation.mutate(submitData);
    }
  }, [formData, items, deliveryAddress, validate, dispatchId, createMutation, updateMutation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading dispatch...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {errors.general && (
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          {errors.general}
        </div>
      )}

      <FormSection title="Dispatch Information">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <FormField
            label="Sales Order"
            required
            error={errors.salesOrderId}
          >
            <select
              value={formData.salesOrderId}
              onChange={(e) => handleSalesOrderChange(e.target.value)}
              disabled={!!dispatchId}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.salesOrderId && "border-destructive"
              )}
            >
              <option value="">Select a sales order</option>
              {salesOrders.map((so: any) => (
                <option key={so.id} value={so.id}>
                  {so.orderNumber} - {so.customerName || so.customer?.displayName || "Unknown Customer"}
                  {so.status && !["CONFIRMED", "IN_PROGRESS"].includes(so.status) && ` (${so.status})`}
                </option>
              ))}
              {/* Show selected order even if not in list (e.g., DRAFT status) */}
              {formData.salesOrderId && !salesOrders.find((so: any) => so.id === formData.salesOrderId) && selectedSalesOrder && (
                <option value={selectedSalesOrder.id} disabled>
                  {selectedSalesOrder.orderNumber} - {selectedSalesOrder.customer?.displayName || "Unknown Customer"} ({selectedSalesOrder.status})
                </option>
              )}
            </select>
            {!dispatchId && !isLoadingSalesOrders && salesOrders.length === 0 && !formData.salesOrderId && (
              <div className="mt-2 space-y-1">
                <p className="text-xs text-muted-foreground">
                  No eligible sales orders found. To create a dispatch:
                </p>
                <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5 ml-2">
                  <li>Create a sales order in the Sales module</li>
                  <li>Orders can be dispatched from DRAFT status (will auto-confirm) or CONFIRMED/IN_PROGRESS status</li>
                  <li>Ensure the sales order doesn't already have a dispatch</li>
                </ul>
              </div>
            )}
            {formData.salesOrderId && selectedSalesOrder && selectedSalesOrder.status === "DRAFT" && (
              <p className="mt-2 text-xs text-muted-foreground bg-primary/10 border border-primary/20 rounded p-2">
                ℹ️ This order is in DRAFT status. It will be automatically confirmed when you create the dispatch (stock will be reserved).
              </p>
            )}
            {formData.salesOrderId && selectedSalesOrder && !["DRAFT", "CONFIRMED", "IN_PROGRESS"].includes(selectedSalesOrder.status) && (
              <p className="mt-2 text-xs text-warning bg-warning/10 border border-warning/20 rounded p-2">
                ⚠️ This sales order has status "{selectedSalesOrder.status}". Only DRAFT, CONFIRMED, or IN_PROGRESS orders can be dispatched.
              </p>
            )}
          </FormField>

          <FormField
            label="Source Location"
            required
            error={errors.sourceLocationId}
          >
            <select
              value={formData.sourceLocationId}
              onChange={(e) => handleChange("sourceLocationId", e.target.value)}
              disabled={isLoadingLocations || locations.length === 0}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.sourceLocationId && "border-destructive"
              )}
            >
              <option value="">
                {isLoadingLocations ? "Loading locations..." : "Select a location"}
              </option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                  {location.code ? ` (${location.code})` : ""}
                </option>
              ))}
            </select>
            {selectedSalesOrder?.fulfillmentLocation && (
              <p className="mt-2 text-xs text-muted-foreground">
                Sales order fulfillment location:{" "}
                <strong>{selectedSalesOrder.fulfillmentLocation.name}</strong>
                {selectedSalesOrder.fulfillmentLocation.code
                  ? ` (${selectedSalesOrder.fulfillmentLocation.code})`
                  : ""}
              </p>
            )}
            {!selectedSalesOrder?.fulfillmentLocation &&
              formData.salesOrderId && (
                <p className="mt-2 text-xs text-muted-foreground">
                  This sales order does not specify a fulfillment location. Select
                  the location that will ship this dispatch.
                </p>
              )}
          </FormField>

          <FormField
            label="Status"
            error={errors.status}
          >
            <select
              value={formData.status}
              onChange={(e) => handleChange("status", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.status && "border-destructive"
              )}
            >
              {DISPATCH_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Dispatch Date"
            error={errors.dispatchDate}
          >
            <input
              type="date"
              value={formData.dispatchDate}
              onChange={(e) => handleChange("dispatchDate", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.dispatchDate && "border-destructive"
              )}
            />
          </FormField>

          <FormField
            label="Shipped Date"
            error={errors.shippedDate}
          >
            <input
              type="date"
              value={formData.shippedDate}
              onChange={(e) => handleChange("shippedDate", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.shippedDate && "border-destructive"
              )}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Shipping Information">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <FormField
            label="Carrier"
            error={errors.carrier}
          >
            <input
              type="text"
              value={formData.carrier}
              onChange={(e) => handleChange("carrier", e.target.value)}
              placeholder="e.g., FedEx, UPS, DHL"
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.carrier && "border-destructive"
              )}
            />
          </FormField>

          <FormField
            label="Tracking Number"
            error={errors.trackingNumber}
          >
            <input
              type="text"
              value={formData.trackingNumber}
              onChange={(e) => handleChange("trackingNumber", e.target.value)}
              placeholder="Enter tracking number"
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.trackingNumber && "border-destructive"
              )}
            />
          </FormField>

          <FormField
            label="Shipping Method"
            error={errors.shippingMethod}
          >
            <select
              value={formData.shippingMethod}
              onChange={(e) => handleChange("shippingMethod", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.shippingMethod && "border-destructive"
              )}
            >
              <option value="">Select shipping method</option>
              {SHIPPING_METHODS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Shipping Cost"
            error={errors.shippingCost}
          >
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.shippingCost}
              onChange={(e) => handleChange("shippingCost", parseFloat(e.target.value) || 0)}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.shippingCost && "border-destructive"
              )}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Delivery Address">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <FormField
            label="Street Address"
            error={errors.deliveryAddress}
          >
            <input
              type="text"
              value={deliveryAddress.street || ""}
              onChange={(e) => setDeliveryAddress((prev) => ({ ...prev, street: e.target.value }))}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary"
              )}
            />
          </FormField>

          <FormField
            label="City"
          >
            <input
              type="text"
              value={deliveryAddress.city || ""}
              onChange={(e) => setDeliveryAddress((prev) => ({ ...prev, city: e.target.value }))}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary"
              )}
            />
          </FormField>

          <FormField
            label="State/Province"
          >
            <input
              type="text"
              value={deliveryAddress.state || ""}
              onChange={(e) => setDeliveryAddress((prev) => ({ ...prev, state: e.target.value }))}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary"
              )}
            />
          </FormField>

          <FormField
            label="ZIP/Postal Code"
          >
            <input
              type="text"
              value={deliveryAddress.zipCode || ""}
              onChange={(e) => setDeliveryAddress((prev) => ({ ...prev, zipCode: e.target.value }))}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary"
              )}
            />
          </FormField>

          <FormField
            label="Country"
          >
            <input
              type="text"
              value={deliveryAddress.country || ""}
              onChange={(e) => setDeliveryAddress((prev) => ({ ...prev, country: e.target.value }))}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary"
              )}
            />
          </FormField>

          <FormField
            label="Contact Person"
          >
            <input
              type="text"
              value={formData.deliveryContact}
              onChange={(e) => handleChange("deliveryContact", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary"
              )}
            />
          </FormField>

          <FormField
            label="Contact Phone"
          >
            <input
              type="tel"
              value={formData.deliveryPhone}
              onChange={(e) => handleChange("deliveryPhone", e.target.value)}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary"
              )}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Dispatch Items" error={errors.items}>
        <div className="space-y-6">
          {items.map((item, index) => {
            const product = selectedSalesOrder?.items.find((i: any) => i.productId === item.productId)?.product;
            return (
              <div key={index} className="rounded-lg border border-border bg-card p-6 shadow-sm">
                <div className="flex items-start justify-between gap-6 mb-4">
                  <div className="grid flex-1 grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Product {index + 1}
                      </label>
                      <div className="text-sm text-muted-foreground">
                        {product?.name || "N/A"}
                      </div>
                      {errors[`item_${index}_productId`] && (
                        <div className="mt-1 text-xs text-destructive">
                          {errors[`item_${index}_productId`]}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, "quantity", parseInt(e.target.value) || 1)}
                        className={cn(
                          "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                          "focus:outline-none focus:ring-2 focus:ring-primary",
                          errors[`item_${index}_quantity`] && "border-destructive"
                        )}
                      />
                      {errors[`item_${index}_quantity`] && (
                        <div className="mt-1 text-xs text-destructive">
                          {errors[`item_${index}_quantity`]}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium">Unit Price</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(index, "unitPrice", parseFloat(e.target.value) || 0)}
                        className={cn(
                          "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                          "focus:outline-none focus:ring-2 focus:ring-primary",
                          errors[`item_${index}_unitPrice`] && "border-destructive"
                        )}
                      />
                      {errors[`item_${index}_unitPrice`] && (
                        <div className="mt-1 text-xs text-destructive">
                          {errors[`item_${index}_unitPrice`]}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium">Description</label>
                      <input
                        type="text"
                        value={item.description || ""}
                        onChange={(e) => handleItemChange(index, "description", e.target.value)}
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(index)}
                      className="mt-6 text-destructive hover:text-destructive/80"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <Button
            type="button"
            variant="outline"
            onClick={handleAddItem}
            className="w-full"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Item
          </Button>
        </div>
      </FormSection>

      <FormSection title="Notes">
        <div className="space-y-4">
          <FormField
            label="Notes"
            error={errors.notes}
          >
            <textarea
              value={formData.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
              rows={3}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.notes && "border-destructive"
              )}
            />
          </FormField>

          <FormField
            label="Internal Notes"
            error={errors.internalNotes}
          >
            <textarea
              value={formData.internalNotes}
              onChange={(e) => handleChange("internalNotes", e.target.value)}
              rows={3}
              className={cn(
                "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm",
                "focus:outline-none focus:ring-2 focus:ring-primary",
                errors.internalNotes && "border-destructive"
              )}
            />
          </FormField>
        </div>
      </FormSection>

      <div className="flex items-center justify-end gap-4 border-t border-border pt-6 mt-8">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : dispatchId ? "Update Dispatch" : "Create Dispatch"}
        </Button>
      </div>
    </form>
  );
}

