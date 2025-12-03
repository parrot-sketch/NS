/**
 * Sales Order Form Component
 * Clean, minimal form for creating/editing sales orders
 */

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X, Trash2 } from "lucide-react";
import { salesOrderService, type CreateSalesOrderData, type SalesOrderStatus } from "@/services/salesOrderService";
import { customerService } from "@/services/customerService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useUnsavedChanges } from "@/hooks";
import { useProducts } from "@/features/items/hooks/useProducts";
import ProductSelector from "@/features/items/components/ProductSelector";

export interface SalesOrderFormProps {
  salesOrderId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const SALES_ORDER_STATUSES: Array<{ value: SalesOrderStatus; label: string }> = [
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

interface SalesOrderItemForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
  totalPrice: number;
  description?: string;
}

export default function SalesOrderForm({ salesOrderId, onSuccess, onCancel }: SalesOrderFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const customerIdParam = searchParams.get("customerId");
  const productIdFromQuery = searchParams.get("productId");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    customerId: string;
    orderDate: string;
    expectedShipmentDate: string;
    referenceNumber: string;
    paymentTerms: string;
    deliveryMethod: string;
    salesperson: string;
    discount: number;
    shippingCharges: number;
    adjustment: number;
    customerNotes: string;
    termsConditions: string;
    notes: string;
  }>({
    customerId: customerIdParam || "",
    orderDate: new Date().toISOString().split("T")[0],
    expectedShipmentDate: "",
    referenceNumber: "",
    paymentTerms: "",
    deliveryMethod: "",
    salesperson: "",
    discount: 0,
    shippingCharges: 0,
    adjustment: 0,
    customerNotes: "",
    termsConditions: "",
    notes: "",
  });

  const [items, setItems] = useState<SalesOrderItemForm[]>([]);

  // Fetch customers
  const { data: customersResponse } = useQuery({
    queryKey: ["customers"],
    queryFn: () => customerService.getCustomers({ limit: 100 }),
  });

  const customers = useMemo(() => {
    if (!customersResponse) return [];
    if ("items" in customersResponse) {
      return customersResponse.items;
    }
    return [];
  }, [customersResponse]);

  // Use the new useProducts hook with sales_order context
  // This automatically filters products that have stock (required for sales)
  const {
    products: inventoryItems,
    isLoading: isLoadingInventoryItems,
  } = useProducts({
    context: "sales_order",
    limit: 100,
  });

  // Load sales order data if editing
  const { data: salesOrder, isLoading: isLoadingSalesOrder } = useQuery({
    queryKey: ["sales-orders", salesOrderId],
    queryFn: async () => {
      if (!salesOrderId) return null;
      return await salesOrderService.getSalesOrderById(salesOrderId);
    },
    enabled: !!salesOrderId,
    staleTime: 5 * 60 * 1000,
  });

  // Update form when sales order loads
  useEffect(() => {
    if (salesOrder) {
      setFormData({
        customerId: salesOrder.customerId,
        orderDate: salesOrder.orderDate.split("T")[0],
        expectedShipmentDate: salesOrder.expectedShipmentDate ? salesOrder.expectedShipmentDate.split("T")[0] : "",
        referenceNumber: salesOrder.referenceNumber || "",
        paymentTerms: salesOrder.paymentTerms || "",
        deliveryMethod: salesOrder.deliveryMethod || "",
        salesperson: salesOrder.salesperson || "",
        discount: salesOrder.discount || 0,
        shippingCharges: salesOrder.shippingCharges || 0,
        adjustment: salesOrder.adjustment || 0,
        customerNotes: salesOrder.customerNotes || "",
        termsConditions: salesOrder.termsConditions || "",
        notes: salesOrder.notes || "",
      });
      setItems(
        salesOrder.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          taxRate: item.taxRate || 0,
          totalPrice: item.totalPrice,
          description: item.description || "",
        }))
      );
    }
  }, [salesOrder]);

  // Pre-fill product when productId is provided in query params
  useEffect(() => {
    if (!salesOrderId && productIdFromQuery && inventoryItems.length > 0 && items.length === 0) {
      const product = inventoryItems.find((p) => p.id === productIdFromQuery);
      if (product) {
        const unitPrice = Number(product.unitPrice) || 0;
        setItems([
          {
            productId: productIdFromQuery,
            quantity: 1,
            unitPrice: unitPrice,
            discount: 0,
            taxRate: 0,
            totalPrice: unitPrice,
            description: "",
          },
        ]);
      }
    }
  }, [salesOrderId, productIdFromQuery, inventoryItems, items.length]);

  // Calculate totals
  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const itemSubtotal = item.unitPrice * item.quantity - (item.discount || 0);
      return sum + itemSubtotal;
    }, 0);
    const discount = formData.discount || 0;
    const shippingCharges = formData.shippingCharges || 0;
    const adjustment = formData.adjustment || 0;
    const total = subtotal - discount + shippingCharges + adjustment;
    return {
      subtotal,
      discount,
      shippingCharges,
      adjustment,
      total,
    };
  }, [items, formData.discount, formData.shippingCharges, formData.adjustment]);

  // Validation
  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.customerId) {
      newErrors.customerId = "Customer is required";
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

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateSalesOrderData) => salesOrderService.createSalesOrder(data),
    onSuccess: (createdSalesOrder) => {
      if (createdSalesOrder && createdSalesOrder.id) {
        queryClient.setQueryData(["sales-orders", createdSalesOrder.id], createdSalesOrder);
        queryClient.invalidateQueries({ 
          queryKey: ["sales-orders"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/sales/orders/${createdSalesOrder.id}`);
        }
      }
    },
    onError: (error: any) => {
      console.error("Create sales order error:", error);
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
        setErrors({ general: error?.message || "Failed to create sales order" });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: Partial<CreateSalesOrderData>) => {
      if (!salesOrderId) throw new Error("Sales Order ID is required for update");
      return salesOrderService.updateSalesOrder(salesOrderId, data);
    },
    onSuccess: (updatedSalesOrder) => {
      if (updatedSalesOrder && updatedSalesOrder.id) {
        queryClient.setQueryData(["sales-orders", salesOrderId], updatedSalesOrder);
        queryClient.invalidateQueries({ 
          queryKey: ["sales-orders"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/sales/orders/${salesOrderId}`);
        }
      }
    },
    onError: (error: any) => {
      console.error("Update sales order error:", error);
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
        setErrors({ general: error?.message || "Failed to update sales order" });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-orders", salesOrderId] });
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingSalesOrder;

  // Unsaved changes guard: consider the form "dirty" once the user has
  // selected a customer, added items, or changed any monetary fields.
  const isDirty =
    !!formData.customerId ||
    items.length > 0 ||
    !!formData.discount ||
    !!formData.shippingCharges ||
    !!formData.adjustment ||
    !!formData.customerNotes ||
    !!formData.notes;

  const { confirmIfUnsaved } = useUnsavedChanges({
    isDirty: !isSubmitting && isDirty,
    message:
      "You have an in-progress sales order. If you leave this page, your changes will be lost.",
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

  const handleItemChange = useCallback((index: number, field: keyof SalesOrderItemForm, value: any) => {
    setItems((prev) => {
      const newItems = [...prev];
      newItems[index] = {
        ...newItems[index],
        [field]: value,
      };

      // Recalculate total price
      if (field === "quantity" || field === "unitPrice" || field === "discount") {
        const item = newItems[index];
        const itemSubtotal = item.unitPrice * item.quantity - (item.discount || 0);
        newItems[index].totalPrice = itemSubtotal;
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
  }, [errors]);

  const handleAddItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        productId: "",
        quantity: 1,
        unitPrice: 0,
        discount: 0,
        taxRate: 0,
        totalPrice: 0,
        description: "",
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

      const salesOrderData: CreateSalesOrderData = {
        customerId: formData.customerId,
        orderDate: formData.orderDate,
        expectedShipmentDate: formData.expectedShipmentDate || undefined,
        referenceNumber: formData.referenceNumber || undefined,
        paymentTerms: formData.paymentTerms || undefined,
        deliveryMethod: formData.deliveryMethod || undefined,
        salesperson: formData.salesperson || undefined,
        discount: formData.discount || undefined,
        shippingCharges: formData.shippingCharges || undefined,
        adjustment: formData.adjustment || undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || undefined,
          taxRate: item.taxRate || undefined,
          description: item.description || undefined,
        })),
        customerNotes: formData.customerNotes || undefined,
        termsConditions: formData.termsConditions || undefined,
        notes: formData.notes || undefined,
      };

      if (salesOrderId) {
        await updateMutation.mutateAsync(salesOrderData);
      } else {
        await createMutation.mutateAsync(salesOrderData);
      }
    },
    [formData, items, validate, salesOrderId, createMutation, updateMutation]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading sales order...</div>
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

      {/* Sales Order Information */}
      <FormSection title="Sales Order Information" required className="border-none p-0">
        <div className="relative">
          <div className="absolute -left-1 top-0 bottom-0 w-1 rounded-full bg-[#5f0f40]" />
          <div className="rounded-lg border border-[#5f0f40]/25 bg-[#5f0f40]/5 p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Customer" required error={errors.customerId}>
                <select
                  id="customerId"
                  value={formData.customerId}
                  onChange={(e) => {
                    handleChange("customerId", e.target.value);
                    // Auto-populate payment terms from customer
                    const selectedCustomer = customers.find((c) => c.id === e.target.value);
                    if (selectedCustomer?.paymentTerms && !formData.paymentTerms) {
                      handleChange("paymentTerms", selectedCustomer.paymentTerms);
                    }
                  }}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={isSubmitting}
                >
                  <option value="">Select a customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.displayName}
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

              <FormField label="Expected Shipment Date" error={errors.expectedShipmentDate}>
                <input
                  type="date"
                  id="expectedShipmentDate"
                  value={formData.expectedShipmentDate}
                  onChange={(e) => handleChange("expectedShipmentDate", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={isSubmitting}
                  min={formData.orderDate}
                />
              </FormField>

              <FormField label="Reference Number (optional)" error={errors.referenceNumber}>
                <input
                  type="text"
                  id="referenceNumber"
                  value={formData.referenceNumber}
                  onChange={(e) => handleChange("referenceNumber", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={isSubmitting}
                  placeholder="Customer PO or external reference"
                />
              </FormField>

              <FormField label="Payment Terms" error={errors.paymentTerms}>
                <input
                  type="text"
                  id="paymentTerms"
                  value={formData.paymentTerms}
                  onChange={(e) => handleChange("paymentTerms", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={isSubmitting}
                  placeholder="Net 30, Due on Receipt"
                />
              </FormField>

              <FormField label="Delivery Method" error={errors.deliveryMethod}>
                <input
                  type="text"
                  id="deliveryMethod"
                  value={formData.deliveryMethod}
                  onChange={(e) => handleChange("deliveryMethod", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={isSubmitting}
                  placeholder="Standard shipping, courier"
                />
              </FormField>

              <FormField label="Salesperson" error={errors.salesperson}>
                <input
                  type="text"
                  id="salesperson"
                  value={formData.salesperson}
                  onChange={(e) => handleChange("salesperson", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={isSubmitting}
                  placeholder="Salesperson name or ID"
                />
              </FormField>
            </div>

            <div className="mt-4 space-y-3">
              <FormField label="Customer Notes" error={errors.customerNotes}>
                <textarea
                  id="customerNotes"
                  value={formData.customerNotes}
                  onChange={(e) => handleChange("customerNotes", e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={isSubmitting}
                  placeholder="Short note visible to the customer"
                />
              </FormField>

              <FormField label="Internal Notes" error={errors.notes}>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleChange("notes", e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  disabled={isSubmitting}
                  placeholder="Internal notes for your team"
                />
              </FormField>
            </div>
          </div>
        </div>
      </FormSection>

      {/* Order Items */}
      <FormSection title="Order Items" required className="border-none p-0">
        <div className="relative">
          <div className="absolute -left-1 top-0 bottom-0 w-1 rounded-full bg-[#5f0f40]" />
          <div className="rounded-lg border border-[#5f0f40]/25 bg-[#5f0f40]/5 p-6">
            {errors.items && (
              <div className="mb-4 text-sm text-error">{errors.items}</div>
            )}

            <div className="space-y-4">
              {items.map((item, index) => {
                const selectedProduct = inventoryItems.find((p) => p.id === item.productId);
                return (
                  <div
                    key={index}
                    className="grid grid-cols-12 gap-4 items-start p-4 border border-border rounded-lg bg-card"
                  >
                    <div className="col-span-12 md:col-span-4">
                      <FormField
                        label="Product"
                        required
                        error={errors[`item_${index}_productId`]}
                      >
                        <ProductSelector
                          value={item.productId}
                          onChange={(productId, product) => {
                            handleItemChange(index, "productId", productId);
                            if (product) {
                              handleItemChange(index, "unitPrice", product.unitPrice || 0);
                            }
                          }}
                          context="sales_order"
                          disabled={isSubmitting || isLoadingInventoryItems}
                          error={errors[`item_${index}_productId`]}
                          placeholder="Search and select a product..."
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Showing products with available stock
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
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "quantity",
                              parseInt(e.target.value) || 0,
                            )
                          }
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
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "unitPrice",
                              parseFloat(e.target.value) || 0,
                            )
                          }
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                          disabled={isSubmitting}
                        />
                      </FormField>
                    </div>

                    <div className="col-span-6 md:col-span-2">
                      <FormField
                        label="Discount"
                        error={errors[`item_${index}_discount`]}
                      >
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.discount || ""}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "discount",
                              parseFloat(e.target.value) || 0,
                            )
                          }
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                          disabled={isSubmitting}
                        />
                      </FormField>
                    </div>

                    <div className="col-span-12 md:col-span-1">
                      <FormField label="Total">
                        <div className="px-3 py-2 text-sm font-medium text-foreground">
                          ${item.totalPrice.toFixed(2)}
                        </div>
                      </FormField>
                    </div>

                    <div className="col-span-12 md:col-span-1 flex items-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="rounded-lg p-2 text-error transition-colors hover:bg-error/10"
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
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Button>

              {/* Totals */}
              {items.length > 0 && (
                <div className="mt-6 border-t border-border pt-6">
                  <div className="flex justify-end">
                    <div className="w-full max-w-xs space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-medium">
                          ${totals.subtotal.toFixed(2)}
                        </span>
                      </div>
                      {totals.discount > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Discount:</span>
                          <span className="font-medium">
                            -${totals.discount.toFixed(2)}
                          </span>
                        </div>
                      )}
                      {totals.shippingCharges > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Shipping:</span>
                          <span className="font-medium">
                            ${totals.shippingCharges.toFixed(2)}
                          </span>
                        </div>
                      )}
                      {totals.adjustment !== 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            Adjustment:
                          </span>
                          <span className="font-medium">
                            {totals.adjustment > 0 ? "+" : ""}
                            ${totals.adjustment.toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-border pt-2 text-lg font-semibold">
                        <span>Total:</span>
                        <span>${totals.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </FormSection>

      {/* Discounts and Adjustments */}
      {items.length > 0 && (
        <FormSection title="Discounts & Adjustments">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField label="Order Discount" error={errors.discount}>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.discount || ""}
                onChange={(e) => handleChange("discount", parseFloat(e.target.value) || 0)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                disabled={isSubmitting}
              />
            </FormField>

            <FormField label="Shipping Charges" error={errors.shippingCharges}>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.shippingCharges || ""}
                onChange={(e) => handleChange("shippingCharges", parseFloat(e.target.value) || 0)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                disabled={isSubmitting}
              />
            </FormField>

            <FormField label="Adjustment" error={errors.adjustment}>
              <input
                type="number"
                step="0.01"
                value={formData.adjustment || ""}
                onChange={(e) => handleChange("adjustment", parseFloat(e.target.value) || 0)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                disabled={isSubmitting}
                placeholder="+/- amount"
              />
            </FormField>
          </div>
        </FormSection>
      )}

      {/* Terms and Conditions */}
      <FormSection title="Terms & Conditions">
        <FormField label="Terms and Conditions" error={errors.termsConditions}>
          <textarea
            id="termsConditions"
            value={formData.termsConditions}
            onChange={(e) => handleChange("termsConditions", e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            disabled={isSubmitting}
            placeholder="Terms and conditions for this sales order..."
          />
        </FormField>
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
          {isSubmitting ? "Saving..." : salesOrderId ? "Update Sales Order" : "Create Sales Order"}
        </Button>
      </div>
    </form>
  );
}



