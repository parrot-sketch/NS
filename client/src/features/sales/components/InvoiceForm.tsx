/**
 * Invoice Form Component
 * Clean, minimal form for creating/editing invoices
 */

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X, Trash2 } from "lucide-react";
import { invoiceService, type CreateInvoiceData, type InvoiceStatus } from "@/services/invoiceService";
import { customerService } from "@/services/customerService";
import { salesOrderService } from "@/services/salesOrderService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useProducts } from "@/features/items/hooks/useProducts";
import ProductSelector from "@/features/items/components/ProductSelector";

export interface InvoiceFormProps {
  invoiceId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const INVOICE_STATUSES: Array<{ value: InvoiceStatus; label: string }> = [
  { value: "DRAFT", label: "Draft" },
  { value: "SENT", label: "Sent" },
  { value: "PARTIALLY_PAID", label: "Partially Paid" },
  { value: "PAID", label: "Paid" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "CANCELLED", label: "Cancelled" },
];

const PAYMENT_TERMS = [
  "Due on Receipt",
  "Net 15",
  "Net 30",
  "Net 45",
  "Net 60",
];

interface InvoiceItemForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
  amount: number;
  description?: string;
}

export default function InvoiceForm({ invoiceId, onSuccess, onCancel }: InvoiceFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const customerIdParam = searchParams.get("customerId");
  const salesOrderIdParam = searchParams.get("salesOrderId");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    customerId: string;
    salesOrderId: string;
    invoiceNumber: string;
    invoiceDate: string;
    dueDate: string;
    referenceNumber: string;
    paymentTerms: string;
    salesperson: string;
    subject: string;
    taxExclusive: boolean;
    discount: number;
    shippingCharges: number;
    adjustment: number;
    notes: string;
    customerNotes: string;
    termsConditions: string;
  }>({
    customerId: customerIdParam || "",
    salesOrderId: salesOrderIdParam || "",
    invoiceNumber: "",
    invoiceDate: new Date().toISOString().split("T")[0],
    dueDate: "",
    referenceNumber: "",
    paymentTerms: "",
    salesperson: "",
    subject: "",
    taxExclusive: false,
    discount: 0,
    shippingCharges: 0,
    adjustment: 0,
    notes: "",
    customerNotes: "",
    termsConditions: "",
  });

  const [items, setItems] = useState<InvoiceItemForm[]>([]);

  // Fetch customers
  const { data: customersResponse, isLoading: isLoadingCustomers } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const response = await customerService.getCustomers({ limit: 100 });
      return response;
    },
    staleTime: 5 * 60 * 1000,
  });

  const customers = useMemo(() => {
    if (!customersResponse) return [];
    if ("items" in customersResponse && Array.isArray(customersResponse.items)) {
      return customersResponse.items;
    }
    if (Array.isArray(customersResponse)) {
      return customersResponse;
    }
    return [];
  }, [customersResponse]);

  // Use the new useProducts hook with sales_order context
  // This automatically filters products that have stock (required for invoicing)
  const {
    products: inventoryItems,
    isLoading: isLoadingInventoryItems,
  } = useProducts({
    context: "sales_order",
    limit: 100,
  });

  // Load sales order when selected (including from URL param)
  const { data: selectedSalesOrder, isLoading: isLoadingSelectedSalesOrder } = useQuery({
    queryKey: ["sales-orders", formData.salesOrderId || salesOrderIdParam],
    queryFn: async () => {
      const orderId = formData.salesOrderId || salesOrderIdParam;
      if (!orderId) return null;
      return await salesOrderService.getSalesOrderById(orderId);
    },
    enabled: !!(formData.salesOrderId || salesOrderIdParam),
    staleTime: 5 * 60 * 1000,
  });

  // Fetch sales orders for the selected customer
  const { data: salesOrdersResponse, isLoading: isLoadingSalesOrders } = useQuery({
    queryKey: ["sales-orders", formData.customerId],
    queryFn: async () => {
      if (!formData.customerId) return null;
      const response = await salesOrderService.getSalesOrders({ customerId: formData.customerId, limit: 100 });
      return response;
    },
    enabled: !!formData.customerId,
    staleTime: 2 * 60 * 1000,
  });

  const salesOrders = useMemo(() => {
    if (!salesOrdersResponse) return [];
    if ("items" in salesOrdersResponse && Array.isArray(salesOrdersResponse.items)) {
      return salesOrdersResponse.items;
    }
    return [];
  }, [salesOrdersResponse]);

  // Load invoice data if editing
  const { data: invoice, isLoading: isLoadingInvoice } = useQuery({
    queryKey: ["invoices", invoiceId],
    queryFn: async () => {
      if (!invoiceId) return null;
      return await invoiceService.getInvoiceById(invoiceId);
    },
    enabled: !!invoiceId,
    staleTime: 5 * 60 * 1000,
  });

  // Update form when invoice loads
  useEffect(() => {
    if (invoice) {
      setFormData({
        customerId: invoice.customerId,
        salesOrderId: invoice.salesOrderId || "",
        invoiceNumber: invoice.invoiceNumber,
        invoiceDate: invoice.invoiceDate.split("T")[0],
        dueDate: invoice.dueDate ? invoice.dueDate.split("T")[0] : "",
        referenceNumber: invoice.referenceNumber || "",
        paymentTerms: invoice.paymentTerms || "",
        salesperson: invoice.salesperson || "",
        subject: invoice.subject || "",
        taxExclusive: invoice.taxExclusive,
        discount: invoice.discount || 0,
        shippingCharges: invoice.shippingCharges || 0,
        adjustment: invoice.adjustment || 0,
        notes: invoice.notes || "",
        customerNotes: invoice.customerNotes || "",
        termsConditions: invoice.termsConditions || "",
      });
      setItems(
        invoice.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          taxRate: item.taxRate || 0,
          amount: item.amount,
          description: item.description || "",
        }))
      );
    }
  }, [invoice]);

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

    if (!formData.invoiceDate) {
      newErrors.invoiceDate = "Invoice date is required";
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
    mutationFn: (data: CreateInvoiceData) => invoiceService.createInvoice(data),
    onSuccess: (createdInvoice) => {
      if (createdInvoice && createdInvoice.id) {
        queryClient.setQueryData(["invoices", createdInvoice.id], createdInvoice);
        queryClient.invalidateQueries({ 
          queryKey: ["invoices"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/sales/invoices/${createdInvoice.id}`);
        }
      }
    },
    onError: (error: any) => {
      console.error("Create invoice error:", error);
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
        setErrors({ general: error?.message || "Failed to create invoice" });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: Partial<CreateInvoiceData>) => {
      if (!invoiceId) throw new Error("Invoice ID is required for update");
      return invoiceService.updateInvoice(invoiceId, data);
    },
    onSuccess: (updatedInvoice) => {
      if (updatedInvoice && updatedInvoice.id) {
        queryClient.setQueryData(["invoices", invoiceId], updatedInvoice);
        queryClient.invalidateQueries({ 
          queryKey: ["invoices"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/sales/invoices/${invoiceId}`);
        }
      }
    },
    onError: (error: any) => {
      console.error("Update invoice error:", error);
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
        setErrors({ general: error?.message || "Failed to update invoice" });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices", invoiceId] });
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingInvoice;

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

  const handleItemChange = useCallback((index: number, field: keyof InvoiceItemForm, value: any) => {
    setItems((prev) => {
      const newItems = [...prev];
      newItems[index] = {
        ...newItems[index],
        [field]: value,
      };

      // Recalculate amount
      if (field === "quantity" || field === "unitPrice" || field === "discount" || field === "taxRate") {
        const item = newItems[index];
        const subtotal = item.unitPrice * item.quantity - (item.discount || 0);
        const taxAmount = subtotal * ((item.taxRate || 0) / 100);
        newItems[index].amount = subtotal + taxAmount;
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
        amount: 0,
        description: "",
      },
    ]);
  }, []);

  const handleRemoveItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Stable values for dependency array (always same type and always present)
  const salesOrderId = selectedSalesOrder?.id ?? null;
  const stableInvoiceId = invoiceId ?? null;
  const stableSalesOrderIdParam = salesOrderIdParam ?? null;

  // Pre-fill form from sales order (including when loaded from URL param)
  useEffect(() => {
    // Only run if we have a sales order, not editing, and items haven't been populated yet
    if (!selectedSalesOrder || invoiceId || items.length > 0) {
      return;
    }

    // Pre-fill all form data from sales order in one update
    setFormData((prev) => {
      // Only update if we haven't already populated (avoid overwriting user changes)
      if (prev.customerId && prev.customerId !== selectedSalesOrder.customerId) {
        return prev; // User has already selected a different customer
      }

      return {
        ...prev,
        // Set salesOrderId if we have it from URL param
        salesOrderId: stableSalesOrderIdParam || prev.salesOrderId || selectedSalesOrder.id,
        // Pre-fill customer from sales order
        customerId: prev.customerId || selectedSalesOrder.customerId,
        // Pre-fill other fields from sales order (only if not already set)
        ...(selectedSalesOrder.referenceNumber && !prev.referenceNumber && {
          referenceNumber: selectedSalesOrder.referenceNumber,
        }),
        ...(selectedSalesOrder.paymentTerms && !prev.paymentTerms && {
          paymentTerms: selectedSalesOrder.paymentTerms,
        }),
        ...(selectedSalesOrder.salesperson && !prev.salesperson && {
          salesperson: selectedSalesOrder.salesperson,
        }),
        ...(selectedSalesOrder.customerNotes && !prev.customerNotes && {
          customerNotes: selectedSalesOrder.customerNotes,
        }),
        ...(selectedSalesOrder.termsConditions && !prev.termsConditions && {
          termsConditions: selectedSalesOrder.termsConditions,
        }),
        ...(selectedSalesOrder.notes && !prev.notes && {
          notes: selectedSalesOrder.notes,
        }),
        ...(selectedSalesOrder.discount !== undefined && selectedSalesOrder.discount !== null && !prev.discount && {
          discount: Number(selectedSalesOrder.discount),
        }),
        ...(selectedSalesOrder.shippingCharges !== undefined && selectedSalesOrder.shippingCharges !== null && !prev.shippingCharges && {
          shippingCharges: Number(selectedSalesOrder.shippingCharges),
        }),
        ...(selectedSalesOrder.adjustment !== undefined && selectedSalesOrder.adjustment !== null && !prev.adjustment && {
          adjustment: Number(selectedSalesOrder.adjustment),
        }),
      };
    });

    // Pre-fill items from sales order
    if (selectedSalesOrder.items && selectedSalesOrder.items.length > 0) {
      setItems(
        selectedSalesOrder.items.map((item: any) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          taxRate: item.taxRate || 0,
          amount: item.totalPrice,
          description: item.description || "",
        }))
      );
    }
  }, [
    salesOrderId, // Stable value - always string or null
    stableInvoiceId, // Stable value - always string or null
    items.length, // Always number
    stableSalesOrderIdParam, // Stable value - always string or null
  ]);

  // Load items from sales order when order is manually selected from dropdown
  useEffect(() => {
    if (formData.salesOrderId && salesOrders.length > 0 && !selectedSalesOrder) {
      const selectedOrder = salesOrders.find((o) => o.id === formData.salesOrderId);
      if (selectedOrder && selectedOrder.items && selectedOrder.items.length > 0) {
        // Only auto-populate if items list is empty (don't overwrite user's work)
        if (items.length === 0) {
          setItems(
            selectedOrder.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discount: item.discount || 0,
              taxRate: item.taxRate || 0,
              amount: item.totalPrice,
              description: item.description || "",
            }))
          );
        }
        // Also set payment terms from customer if available
        const selectedCustomer = customers.find((c) => c.id === formData.customerId);
        if (selectedCustomer?.paymentTerms && !formData.paymentTerms) {
          handleChange("paymentTerms", selectedCustomer.paymentTerms);
        }
      }
    }
  }, [formData.salesOrderId, salesOrders, formData.customerId, customers, items.length, handleChange, selectedSalesOrder]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      if (!validate()) {
        return;
      }

      setErrors({});

      // Clean up form data - remove empty strings for optional fields
      const invoiceData: CreateInvoiceData = {
        customerId: formData.customerId.trim(),
        ...(formData.salesOrderId?.trim() && { salesOrderId: formData.salesOrderId.trim() }),
        ...(formData.invoiceNumber?.trim() && { invoiceNumber: formData.invoiceNumber.trim() }),
        invoiceDate: formData.invoiceDate,
        ...(formData.dueDate?.trim() && { dueDate: formData.dueDate.trim() }),
        ...(formData.referenceNumber?.trim() && { referenceNumber: formData.referenceNumber.trim() }),
        ...(formData.paymentTerms?.trim() && { paymentTerms: formData.paymentTerms.trim() }),
        ...(formData.salesperson?.trim() && { salesperson: formData.salesperson.trim() }),
        ...(formData.subject?.trim() && { subject: formData.subject.trim() }),
        taxExclusive: formData.taxExclusive,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          taxRate: item.taxRate || 0,
          ...(item.description?.trim() && { description: item.description.trim() }),
        })),
        discount: formData.discount || 0,
        shippingCharges: formData.shippingCharges || 0,
        adjustment: formData.adjustment || 0,
        ...(formData.notes?.trim() && { notes: formData.notes.trim() }),
        ...(formData.customerNotes?.trim() && { customerNotes: formData.customerNotes.trim() }),
        ...(formData.termsConditions?.trim() && { termsConditions: formData.termsConditions.trim() }),
      };

      if (invoiceId) {
        await updateMutation.mutateAsync(invoiceData);
      } else {
        await createMutation.mutateAsync(invoiceData);
      }
    },
    [formData, items, validate, invoiceId, createMutation, updateMutation]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading invoice...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Header with brand color accent */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-primary opacity-30 rounded-lg blur-xl"></div>
        <div className="relative flex items-center justify-between border-b-2 border-primary/20 pb-4 bg-card/50 backdrop-blur-sm rounded-lg p-6">
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-1">
              {invoiceId ? "Edit Invoice" : "New Invoice"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {invoiceId ? "Update invoice information" : "Create a new invoice for customer sales"}
            </p>
          </div>
          {step === "invoices" && (
            <div className="bg-primary/10 border-l-4 border-primary rounded-lg p-4 shadow-sm">
              <p className="text-sm text-foreground">
                <strong className="text-primary">Great!</strong> You're setting up your sales module. Create your first invoice to track accounts receivable.
              </p>
            </div>
          )}
        </div>
      </div>

      {errors.general && (
        <div className="bg-error/10 border-l-4 border-error rounded-lg p-4 shadow-sm">
          <p className="text-sm text-error font-medium">{errors.general}</p>
        </div>
      )}

      {/* Connection Summary */}
      {formData.customerId && (
        <div className="bg-info/10 border-l-4 border-info rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-1">Invoice Connection</p>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>
                  <span className="font-medium">Customer:</span>{" "}
                  {customers.find((c) => c.id === formData.customerId)?.displayName || "Loading..."}
                </p>
                {formData.salesOrderId && (
                  <p>
                    <span className="font-medium">Sales Order:</span>{" "}
                    {salesOrders.find((o) => o.id === formData.salesOrderId)?.orderNumber || "Loading..."}
                  </p>
                )}
                {!formData.salesOrderId && (
                  <p className="text-info">
                    💡 Tip: Link a sales order to auto-populate items and track the relationship
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Information */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-linear-to-b from-primary/60 via-primary/40 to-transparent rounded-full"></div>
        <div className="bg-gradient-primary/30 border border-primary/10 rounded-lg p-6">
          <FormSection 
            title="Invoice Information" 
            description="Connect this invoice to a customer and optionally link it to a sales order"
            className="border-none p-0" 
            required
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Customer" required error={errors.customerId}>
                <select
                  id="customerId"
                  value={formData.customerId}
                  onChange={(e) => {
                    handleChange("customerId", e.target.value);
                    // Clear sales order selection when customer changes
                    handleChange("salesOrderId", "");
                  }}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting || isLoadingCustomers}
                >
                  <option value="">
                    {isLoadingCustomers ? "Loading customers..." : "Select a Customer"}
                  </option>
                  {customers.length === 0 && !isLoadingCustomers && (
                    <option value="" disabled>No customers found. Create a customer first.</option>
                  )}
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.displayName}
                      {customer.companyName && ` (${customer.companyName})`}
                    </option>
                  ))}
                </select>
                {customers.length === 0 && !isLoadingCustomers && (
                  <p className="text-xs text-muted-foreground mt-1">
                    <a href="/sales/customers/new" className="text-primary hover:underline">
                      Create a customer
                    </a> to get started
                  </p>
                )}
              </FormField>

              <FormField label="Sales Order" error={errors.salesOrderId}>
                <select
                  id="salesOrderId"
                  value={formData.salesOrderId}
                  onChange={(e) => handleChange("salesOrderId", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting || !formData.customerId || isLoadingSalesOrders}
                >
                  <option value="">
                    {!formData.customerId
                      ? "Select a customer first"
                      : isLoadingSalesOrders
                      ? "Loading sales orders..."
                      : "Select a Sales Order (Optional)"}
                  </option>
                  {salesOrders.length === 0 && formData.customerId && !isLoadingSalesOrders && (
                    <option value="" disabled>No sales orders found for this customer</option>
                  )}
                  {salesOrders.map((order) => (
                    <option key={order.id} value={order.id}>
                      {order.orderNumber} - ${order.totalAmount.toFixed(2)} ({order.status})
                    </option>
                  ))}
                </select>
                {formData.customerId && salesOrders.length === 0 && !isLoadingSalesOrders && (
                  <p className="text-xs text-muted-foreground mt-1">
                    No sales orders found.{" "}
                    <a 
                      href={`/sales/orders/new?customerId=${formData.customerId}`} 
                      className="text-primary hover:underline"
                    >
                      Create a sales order
                    </a> for this customer
                  </p>
                )}
                {formData.customerId && salesOrders.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Selecting a sales order will auto-populate items
                  </p>
                )}
              </FormField>

              <FormField label="Invoice Number" error={errors.invoiceNumber}>
                <input
                  type="text"
                  id="invoiceNumber"
                  value={formData.invoiceNumber}
                  onChange={(e) => handleChange("invoiceNumber", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Auto-generated if left empty"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Invoice Date" required error={errors.invoiceDate}>
                <input
                  type="date"
                  id="invoiceDate"
                  value={formData.invoiceDate}
                  onChange={(e) => handleChange("invoiceDate", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Due Date" error={errors.dueDate}>
                <input
                  type="date"
                  id="dueDate"
                  value={formData.dueDate}
                  onChange={(e) => handleChange("dueDate", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                  min={formData.invoiceDate}
                />
              </FormField>

              <FormField label="Reference Number" error={errors.referenceNumber}>
                <input
                  type="text"
                  id="referenceNumber"
                  value={formData.referenceNumber}
                  onChange={(e) => handleChange("referenceNumber", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Payment Terms" error={errors.paymentTerms}>
                <select
                  id="paymentTerms"
                  value={formData.paymentTerms}
                  onChange={(e) => handleChange("paymentTerms", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                >
                  <option value="">Select Payment Terms</option>
                  {formData.customerId && (() => {
                    const selectedCustomer = customers.find((c) => c.id === formData.customerId);
                    if (selectedCustomer?.paymentTerms && !PAYMENT_TERMS.includes(selectedCustomer.paymentTerms)) {
                      return (
                        <option key={selectedCustomer.paymentTerms} value={selectedCustomer.paymentTerms}>
                          {selectedCustomer.paymentTerms} (from customer)
                        </option>
                      );
                    }
                    return null;
                  })()}
                  {PAYMENT_TERMS.map((term) => (
                    <option key={term} value={term}>
                      {term}
                    </option>
                  ))}
                </select>
                {formData.customerId && (() => {
                  const selectedCustomer = customers.find((c) => c.id === formData.customerId);
                  if (selectedCustomer?.paymentTerms && !formData.paymentTerms) {
                    return (
                      <p className="text-xs text-muted-foreground mt-1">
                        Customer default: <span className="font-medium">{selectedCustomer.paymentTerms}</span>
                      </p>
                    );
                  }
                  return null;
                })()}
              </FormField>

              <FormField label="Salesperson" error={errors.salesperson}>
                <input
                  type="text"
                  id="salesperson"
                  value={formData.salesperson}
                  onChange={(e) => handleChange("salesperson", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Subject" error={errors.subject}>
                <input
                  type="text"
                  id="subject"
                  value={formData.subject}
                  onChange={(e) => handleChange("subject", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Tax Exclusive">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    id="taxExclusive"
                    checked={formData.taxExclusive}
                    onChange={(e) => handleChange("taxExclusive", e.target.checked)}
                    className="rounded border-border"
                    disabled={isSubmitting}
                  />
                  <span className="text-sm">Tax Exclusive</span>
                </label>
              </FormField>
            </div>
          </FormSection>
        </div>
      </div>

      {/* Items */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-linear-to-b from-accent/60 via-accent/40 to-transparent rounded-full"></div>
        <div className="bg-gradient-accent/20 border border-accent/10 rounded-lg p-6">
          <FormSection title="Items" className="border-none p-0" required>
            {errors.items && (
              <div className="mb-4 text-sm text-error">{errors.items}</div>
            )}

            <div className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-4 items-start p-4 border border-border rounded-lg">
                  <div className="col-span-12 md:col-span-4">
                    <FormField label="Product" error={errors[`item_${index}_productId`]}>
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
                    <FormField label="Quantity" error={errors[`item_${index}_quantity`]}>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, "quantity", parseInt(e.target.value) || 0)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        disabled={isSubmitting}
                      />
                    </FormField>
                  </div>

                  <div className="col-span-6 md:col-span-2">
                    <FormField label="Rate" error={errors[`item_${index}_unitPrice`]}>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(index, "unitPrice", parseFloat(e.target.value) || 0)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        disabled={isSubmitting}
                      />
                    </FormField>
                  </div>

                  <div className="col-span-6 md:col-span-2">
                    <FormField label="Discount">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.discount || 0}
                        onChange={(e) => handleItemChange(index, "discount", parseFloat(e.target.value) || 0)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        disabled={isSubmitting}
                      />
                    </FormField>
                  </div>

                  <div className="col-span-6 md:col-span-1">
                    <FormField label="Amount">
                      <div className="px-3 py-2 text-sm font-medium">
                        ${item.amount.toFixed(2)}
                      </div>
                    </FormField>
                  </div>

                  <div className="col-span-12 md:col-span-1 flex items-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveItem(index)}
                      className="text-destructive"
                      disabled={isSubmitting}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}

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
          </FormSection>
        </div>
      </div>

      {/* Summary */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-linear-to-b from-info/60 via-info/40 to-transparent rounded-full"></div>
        <div className="bg-gradient-to-br from-info/10 to-transparent border border-info/10 rounded-lg p-6">
          <FormSection title="Summary" className="border-none p-0">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal:</span>
                <span className="font-medium">${totals.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Discount:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.discount}
                    onChange={(e) => handleChange("discount", parseFloat(e.target.value) || 0)}
                    className="w-24 rounded-lg border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={isSubmitting}
                  />
                  <span className="font-medium">${totals.discount.toFixed(2)}</span>
                </div>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.shippingCharges}
                    onChange={(e) => handleChange("shippingCharges", parseFloat(e.target.value) || 0)}
                    className="w-24 rounded-lg border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={isSubmitting}
                  />
                  <span className="font-medium">${totals.shippingCharges.toFixed(2)}</span>
                </div>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Adjustment:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={formData.adjustment}
                    onChange={(e) => handleChange("adjustment", parseFloat(e.target.value) || 0)}
                    className="w-24 rounded-lg border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={isSubmitting}
                  />
                  <span className="font-medium">${totals.adjustment.toFixed(2)}</span>
                </div>
              </div>
              <div className="flex justify-between pt-2 border-t border-border">
                <span className="font-semibold">Total:</span>
                <span className="text-lg font-bold">${totals.total.toFixed(2)}</span>
              </div>
            </div>
          </FormSection>
        </div>
      </div>

      {/* Additional Notes */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-linear-to-b from-secondary/50 via-secondary/30 to-transparent rounded-full"></div>
        <div className="bg-card border border-secondary/10 rounded-lg p-6 shadow-sm">
          <FormSection title="Additional Information" className="border-none p-0">
            <div className="space-y-4">
              <FormField label="Notes" error={errors.notes}>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleChange("notes", e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Customer Notes" error={errors.customerNotes}>
                <textarea
                  id="customerNotes"
                  value={formData.customerNotes}
                  onChange={(e) => handleChange("customerNotes", e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Will be displayed on invoice"
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField label="Terms & Conditions" error={errors.termsConditions}>
                <textarea
                  id="termsConditions"
                  value={formData.termsConditions}
                  onChange={(e) => handleChange("termsConditions", e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Enter the terms and conditions..."
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          </FormSection>
        </div>
      </div>

      {/* Actions */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-primary opacity-20 rounded-lg blur-xl"></div>
        <div className="relative flex items-center justify-between border-t-2 border-primary/20 pt-6 bg-card/30 backdrop-blur-sm rounded-lg p-4">
          <div>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                Cancel
              </Button>
            )}
          </div>
          <div className="flex gap-3">
            <Button 
              type="submit" 
              variant="primary" 
              disabled={isSubmitting || !!errors.customerId || !!errors.items}
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-glow-primary/50 transition-all duration-200 min-w-[140px]"
            >
              {isSubmitting ? "Saving..." : invoiceId ? "Update Invoice" : "Create Invoice"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}



