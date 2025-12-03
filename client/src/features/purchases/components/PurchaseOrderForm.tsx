/**
 * Purchase Order Form Component
 * Clean, minimal form for creating/editing purchase orders
 */

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X, Trash2 } from "lucide-react";
import { orderService, type CreateOrderData, type OrderItem, type OrderStatus } from "@/services/orderService";
import { supplierService } from "@/services/supplierService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useUnsavedChanges } from "@/hooks";
import { useProducts } from "@/features/items/hooks/useProducts";
import ProductSelector from "@/features/items/components/ProductSelector";

export interface PurchaseOrderFormProps {
  orderId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const ORDER_STATUSES: Array<{ value: OrderStatus; label: string }> = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "ORDERED", label: "Ordered" },
  { value: "IN_TRANSIT", label: "In Transit" },
  { value: "RECEIVED", label: "Received" },
  { value: "CANCELLED", label: "Cancelled" },
];

interface OrderItemForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export default function PurchaseOrderForm({ orderId, onSuccess, onCancel }: PurchaseOrderFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const productIdFromQuery = searchParams.get("productId");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    supplierId: string;
    orderDate: string;
    expectedDeliveryDate: string;
    notes: string;
    status: OrderStatus;
  }>({
    supplierId: "",
    orderDate: new Date().toISOString().split("T")[0],
    expectedDeliveryDate: "",
    notes: "",
    status: "PENDING",
  });

  const [items, setItems] = useState<OrderItemForm[]>([]);

  // Fetch suppliers
  const { data: suppliersResponse } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => supplierService.getSuppliers({ limit: 100 }),
  });

  const suppliers = useMemo(() => {
    if (!suppliersResponse) return [];
    if ("items" in suppliersResponse) {
      return suppliersResponse.items;
    }
    return [];
  }, [suppliersResponse]);

  // Use the new useProducts hook with purchase_order context
  // This automatically filters products that have stock or have been stocked before
  const {
    products,
    isLoading: isLoadingProducts,
  } = useProducts({
    context: "purchase_order",
    limit: 100,
  });

  // Load order data if editing
  const { data: order, isLoading: isLoadingOrder } = useQuery({
    queryKey: ["orders", orderId],
    queryFn: async () => {
      if (!orderId) return null;
      return await orderService.getOrderById(orderId);
    },
    enabled: !!orderId,
    staleTime: 5 * 60 * 1000,
  });

  // Update form when order loads
  useEffect(() => {
    if (order) {
      setFormData({
        supplierId: order.supplierId || "",
        orderDate: order.orderDate ? order.orderDate.split("T")[0] : new Date().toISOString().split("T")[0],
        expectedDeliveryDate: order.expectedDeliveryDate ? order.expectedDeliveryDate.split("T")[0] : "",
        notes: order.notes || "",
        status: order.status,
      });
      setItems(
        order.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        }))
      );
    }
  }, [order]);

  // Pre-fill product when productId is provided in query params
  useEffect(() => {
    if (!orderId && productIdFromQuery && products.length > 0 && items.length === 0) {
      const product = products.find((p) => p.id === productIdFromQuery);
      if (product) {
        setItems([
          {
            productId: productIdFromQuery,
            quantity: 1,
            unitPrice: Number(product.unitPrice) || 0,
            totalPrice: Number(product.unitPrice) || 0,
          },
        ]);
      }
    }
  }, [orderId, productIdFromQuery, products, items.length]);

  // Calculate totals
  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    return {
      subtotal,
      total: subtotal,
    };
  }, [items]);

  // Validation
  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.supplierId) {
      newErrors.supplierId = "Supplier is required";
    }

    if (!formData.orderDate) {
      newErrors.orderDate = "Order date is required";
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

  // Create mutation with optimistic updates
  const createMutation = useMutation({
    mutationFn: (data: CreateOrderData) => orderService.createOrder(data),
    // Optimistic update: Add to list immediately
    onMutate: async (newOrderData) => {
      // Cancel outgoing queries to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: ["orders"] });

      // Snapshot previous orders list
      const previousOrders = queryClient.getQueryData<any>(["orders", {}]);

      // Optimistically add new order to list
      if (previousOrders) {
        const optimisticOrder = {
          id: `temp-${Date.now()}`,
          orderNumber: "Creating...",
          supplierId: newOrderData.supplierId,
          status: "PENDING" as const,
          orderDate: newOrderData.orderDate || new Date().toISOString(),
          expectedDeliveryDate: newOrderData.expectedDeliveryDate || null,
          totalAmount: newOrderData.items.reduce(
            (sum, item) => sum + item.quantity * item.unitPrice,
            0
          ),
          items: newOrderData.items.map((item) => ({
            id: `temp-${Date.now()}`,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.quantity * item.unitPrice,
          })),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        queryClient.setQueryData(["orders", {}], {
          ...previousOrders,
          items: [optimisticOrder, ...(previousOrders.items || [])],
          total: (previousOrders.total || 0) + 1,
        });
      }

      return { previousOrders };
    },
    onError: (error: any, newOrderData, context) => {
      // Rollback optimistic update
      if (context?.previousOrders) {
        queryClient.setQueryData(["orders", {}], context.previousOrders);
      }
      
      // Handle error display
      console.error("Create order error:", error);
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
        setErrors({ general: error?.message || "Failed to create purchase order" });
      }
    },
    onSuccess: (createdOrder) => {
      if (createdOrder && createdOrder.id) {
        // Update cache with real data from server
        queryClient.setQueryData(["orders", createdOrder.id], createdOrder);
        // Invalidate list to get fresh data
        queryClient.invalidateQueries({ 
          queryKey: ["orders"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/purchases/orders/${createdOrder.id}`);
        }
      }
    },
    onSettled: () => {
      // Always refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  // Update mutation with optimistic updates
  const updateMutation = useMutation({
    mutationFn: (data: Partial<CreateOrderData>) => {
      if (!orderId) throw new Error("Order ID is required for update");
      return orderService.updateOrder(orderId, data);
    },
    // Optimistic update
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: ["orders", orderId] });
      const previousOrder = queryClient.getQueryData<any>(["orders", orderId]);

      if (previousOrder) {
        const totalAmount = newData.items
          ? newData.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
          : previousOrder.totalAmount;

        queryClient.setQueryData(["orders", orderId], {
          ...previousOrder,
          ...newData,
          totalAmount,
          updatedAt: new Date().toISOString(),
        });
      }

      return { previousOrder };
    },
    onError: (error: any, newData, context) => {
      // Rollback optimistic update
      if (context?.previousOrder) {
        queryClient.setQueryData(["orders", orderId], context.previousOrder);
      }
      
      // Handle error display
      console.error("Update order error:", error);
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
        setErrors({ general: error?.message || "Failed to update purchase order" });
      }
    },
    onSuccess: (updatedOrder) => {
      if (updatedOrder && updatedOrder.id) {
        queryClient.setQueryData(["orders", orderId], updatedOrder);
        queryClient.invalidateQueries({ 
          queryKey: ["orders"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/purchases/orders/${orderId}`);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", orderId] });
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingOrder;

  // Unsaved changes guard: mark dirty when supplier, dates, notes, or any items exist.
  const isDirty =
    !!formData.supplierId ||
    items.length > 0 ||
    !!formData.expectedDeliveryDate ||
    !!formData.notes;

  const { confirmIfUnsaved } = useUnsavedChanges({
    isDirty: !isSubmitting && isDirty,
    message:
      "You have an in-progress purchase order. If you leave this page, your changes will be lost.",
  });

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

  /**
   * Handle product selection for a line item.
   * - If the product is already on another line, merge quantities into the existing line
   *   and remove the duplicate row.
   * - Otherwise, set the product and default unit price.
   */
  const handleProductChange = useCallback(
    (index: number, productId: string) => {
      if (!productId) {
        // Reset product on this line
        setItems((prev) => {
          const next = [...prev];
          if (!next[index]) return next;
          const quantity = next[index].quantity || 1;
          next[index] = {
            ...next[index],
            productId: "",
            unitPrice: 0,
            totalPrice: quantity * 0,
          };
          return next;
        });

        setErrors((prev) => {
          const next = { ...prev };
          delete next[`item_${index}_productId`];
          return next;
        });
        return;
      }

      setItems((prev) => {
        const next = [...prev];
        const product = products.find((p) => p.id === productId);
        const defaultUnitPrice = product?.unitPrice ?? next[index]?.unitPrice ?? 0;

        // Check if this product already exists on another row
        const existingIndex = next.findIndex(
          (item, i) => i !== index && item.productId === productId
        );

        if (existingIndex !== -1) {
          // Merge current row into existing row
          const source = next[index] ?? {
            productId,
            quantity: 1,
            unitPrice: defaultUnitPrice,
            totalPrice: defaultUnitPrice,
          };
          const target = next[existingIndex];

          const mergedQuantity = (target.quantity || 0) + (source.quantity || 0) || 1;
          const unitPrice = defaultUnitPrice;

          next[existingIndex] = {
            ...target,
            productId,
            quantity: mergedQuantity,
            unitPrice,
            totalPrice: mergedQuantity * unitPrice,
          };

          // Remove the duplicate row
          next.splice(index, 1);
        } else {
          // No duplicate – just set product and unit price on this row
          const current = next[index] ?? {
            productId: "",
            quantity: 1,
            unitPrice: defaultUnitPrice,
            totalPrice: defaultUnitPrice,
          };
          const quantity = current.quantity || 1;

          next[index] = {
            ...current,
            productId,
            unitPrice: defaultUnitPrice,
            totalPrice: quantity * defaultUnitPrice,
          };
        }

        return next;
      });

      // Clear product-related errors for this row
      setErrors((prev) => {
        const next = { ...prev };
        delete next[`item_${index}_productId`];
        delete next[`item_${index}_unitPrice`];
        return next;
      });
    },
    [products]
  );

  const handleItemChange = useCallback(
    (index: number, field: keyof OrderItemForm, value: any) => {
      setItems((prev) => {
        const newItems = [...prev];
        if (!newItems[index]) {
          newItems[index] = {
            productId: "",
            quantity: 1,
            unitPrice: 0,
            totalPrice: 0,
          };
        }

        newItems[index] = {
          ...newItems[index],
          [field]: value,
        };

        // Recalculate total price
        if (field === "quantity" || field === "unitPrice") {
          const quantity = newItems[index].quantity || 0;
          const unitPrice = newItems[index].unitPrice || 0;
          newItems[index].totalPrice = quantity * unitPrice;
        }

        return newItems;
      });

      // Clear error for this field
      const errorKey = `item_${index}_${field}`;
      if (errors[errorKey]) {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[errorKey];
          return newErrors;
        });
      }
    },
    [errors]
  );

  const handleAddItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        productId: "",
        quantity: 1,
        unitPrice: 0,
        totalPrice: 0,
      },
    ]);
  }, []);

  const handleRemoveItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      if (!validate()) {
        return;
      }

      setErrors({});

      const orderData: CreateOrderData = {
        supplierId: formData.supplierId,
        orderDate: formData.orderDate,
        expectedDeliveryDate: formData.expectedDeliveryDate || undefined,
        notes: formData.notes || undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      };

      if (orderId) {
        await updateMutation.mutateAsync(orderData);
      } else {
        await createMutation.mutateAsync(orderData);
      }
    },
    [formData, items, validate, orderId, createMutation, updateMutation]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading order...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errors.general && (
        <div className="bg-error/10 border border-error/20 rounded-lg p-4 text-sm text-error">
          {errors.general}
        </div>
      )}

      {/* Order Information */}
      <FormSection title="Order Information" required>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField label="Supplier" required error={errors.supplierId}>
            <select
              id="supplierId"
              value={formData.supplierId}
              onChange={(e) => handleChange("supplierId", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
            >
              <option value="">Select a supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.displayName}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Order Date" required error={errors.orderDate}>
            <input
              type="date"
              id="orderDate"
              value={formData.orderDate}
              onChange={(e) => handleChange("orderDate", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Expected Delivery Date" error={errors.expectedDeliveryDate}>
            <input
              type="date"
              id="expectedDeliveryDate"
              value={formData.expectedDeliveryDate}
              onChange={(e) => handleChange("expectedDeliveryDate", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
              min={formData.orderDate}
            />
          </FormField>

          {orderId && (
            <FormField label="Status">
              <select
                id="status"
                value={formData.status}
                onChange={(e) => handleChange("status", e.target.value as OrderStatus)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                disabled={isSubmitting}
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </FormField>
          )}
        </div>

        <FormField label="Notes" error={errors.notes}>
          <textarea
            id="notes"
            value={formData.notes}
            onChange={(e) => handleChange("notes", e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            disabled={isSubmitting}
            placeholder="Additional notes or instructions..."
          />
        </FormField>
      </FormSection>

      {/* Order Items */}
      <FormSection title="Order Items" required>
        {errors.items && (
          <div className="text-sm text-error mb-4">{errors.items}</div>
        )}

        <div className="space-y-4">
          {items.map((item, index) => {
            const selectedProduct = products.find((p) => p.id === item.productId);
            return (
              <div
                key={index}
                className="grid grid-cols-12 gap-4 items-start p-4 border border-border rounded-lg bg-card"
              >
                <div className="col-span-12 md:col-span-5">
                  <FormField
                    label="Product"
                    required
                    error={errors[`item_${index}_productId`]}
                  >
                    <ProductSelector
                      value={item.productId}
                      onChange={(productId, product) => {
                        handleProductChange(index, productId);
                        if (product) {
                          setItems((prev) => {
                            const updated = [...prev];
                            updated[index] = {
                              ...updated[index],
                              unitPrice: product.unitPrice || 0,
                            };
                            return updated;
                          });
                        }
                      }}
                      context="purchase_order"
                      disabled={isSubmitting || isLoadingProducts}
                      error={errors[`item_${index}_productId`]}
                      placeholder="Search and select a product..."
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Showing products that are in stock or have been stocked before
                    </p>
                  </FormField>
                </div>

                <div className="col-span-6 md:col-span-2">
                  <FormField
                    label="Quantity"
                    required
                    error={errors[`item_${index}_quantity`]}
                  >
                    <input
                      type="number"
                      min="1"
                      value={item.quantity || ""}
                      onChange={(e) => handleItemChange(index, "quantity", parseInt(e.target.value) || 0)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      disabled={isSubmitting}
                    />
                  </FormField>
                </div>

                <div className="col-span-6 md:col-span-2">
                  <FormField
                    label="Unit Price"
                    required
                    error={errors[`item_${index}_unitPrice`]}
                  >
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.unitPrice || ""}
                      onChange={(e) => handleItemChange(index, "unitPrice", parseFloat(e.target.value) || 0)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      disabled={isSubmitting}
                    />
                  </FormField>
                </div>

                <div className="col-span-12 md:col-span-2">
                  <FormField label="Total">
                    <div className="px-3 py-2 text-sm font-medium text-foreground">
                      ${(item.totalPrice || 0).toFixed(2)}
                    </div>
                  </FormField>
                </div>

                <div className="col-span-12 md:col-span-1 flex items-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    className="p-2 text-error hover:bg-error/10 rounded-lg transition-colors"
                    disabled={isSubmitting}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <Button
            type="button"
            variant="outline"
            onClick={handleAddItem}
            disabled={isSubmitting}
            className="w-full"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Item
          </Button>
        </div>

        {/* Totals */}
        {items.length > 0 && (
          <div className="mt-6 pt-6 border-t border-border">
            <div className="flex justify-end">
              <div className="w-full max-w-xs space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">${totals.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold pt-2 border-t border-border">
                  <span>Total:</span>
                  <span>${totals.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </FormSection>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (!confirmIfUnsaved()) return;
              onCancel();
            }}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : orderId ? "Update Order" : "Create Order"}
        </Button>
      </div>
    </form>
  );
}

