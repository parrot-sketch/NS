/**
 * Bill Form Component
 * Clean, minimal form for creating/editing bills
 */

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X, Trash2 } from "lucide-react";
import { billService, type CreateBillData, type BillItem, type BillStatus } from "@/services/billService";
import { supplierService } from "@/services/supplierService";
import { productService } from "@/services/productService";
import { orderService } from "@/services/orderService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface BillFormProps {
  billId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const BILL_STATUSES: Array<{ value: BillStatus; label: string }> = [
  { value: "DRAFT", label: "Draft" },
  { value: "UNPAID", label: "Unpaid" },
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

interface BillItemForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
  amount: number;
  description?: string;
}

export default function BillForm({ billId, onSuccess, onCancel }: BillFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");
  const step = searchParams.get("step");
  const initialOrderId = searchParams.get("orderId");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<React.ReactNode | null>(null);
  const [formData, setFormData] = useState<{
    supplierId: string;
    orderId: string;
    billNumber: string;
    billDate: string;
    dueDate: string;
    paymentTerms: string;
    subject: string;
    taxExclusive: boolean;
    discount: number;
    adjustment: number;
    notes: string;
    customerNotes: string;
    termsConditions: string;
  }>({
    supplierId: "",
    orderId: "",
    billNumber: "",
    billDate: new Date().toISOString().split("T")[0],
    dueDate: "",
    paymentTerms: "",
    subject: "",
    taxExclusive: false,
    discount: 0,
    adjustment: 0,
    notes: "",
    customerNotes: "",
    termsConditions: "",
  });

  const [items, setItems] = useState<BillItemForm[]>([]);

  // Fetch suppliers
  const { data: suppliersResponse, isLoading: isLoadingSuppliers } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => {
      const response = await supplierService.getSuppliers({ limit: 100 });
      return response;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const suppliers = useMemo(() => {
    if (!suppliersResponse) return [];
    // Backend returns SupplierListResponseDto with items property
    if ("items" in suppliersResponse && Array.isArray(suppliersResponse.items)) {
      return suppliersResponse.items;
    }
    // Fallback: if response is an array directly
    if (Array.isArray(suppliersResponse)) {
      return suppliersResponse;
    }
    return [];
  }, [suppliersResponse]);

  // Fetch the specific order if orderId is provided in URL (must be before products useMemo)
  const { data: selectedOrder, isLoading: isLoadingSelectedOrder } = useQuery({
    queryKey: ["orders", initialOrderId],
    queryFn: async () => {
      if (!initialOrderId) return null;
      return await orderService.getOrderById(initialOrderId);
    },
    enabled: !!initialOrderId && !billId,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch products from catalog
  const { data: productsResponse } = useQuery({
    queryKey: ["products", { limit: 100 }],
    queryFn: async () => {
      const response = await productService.getProducts({ limit: 100 });

      if (response && typeof response === "object") {
        if ("data" in response && Array.isArray((response as any).data)) {
          return (response as any).data;
        }
        if ("items" in response && Array.isArray((response as any).items)) {
          return (response as any).items;
        }
      }

      return [];
    },
    staleTime: 60 * 1000,
  });

  // Merge products from catalog with products from selected order (if any)
  // This ensures products from the order are available in the dropdown even if not in the main products list
  const products = useMemo(() => {
    const catalogProducts = productsResponse || [];
    if (selectedOrder?.items) {
      // Extract unique products from order items
      const orderProducts = selectedOrder.items
        .filter((item) => item.product)
        .map((item) => ({
          id: item.product!.id,
          name: item.product!.name,
          sku: item.product!.sku,
          unitPrice: Number(item.product!.unitPrice) || 0,
        }))
        .filter((product, index, self) => 
          index === self.findIndex((p) => p.id === product.id)
        );
      
      // Merge: add order products that aren't already in catalog products
      const mergedProducts = [...catalogProducts];
      orderProducts.forEach((orderProduct) => {
        if (!mergedProducts.some((p) => p.id === orderProduct.id)) {
          mergedProducts.push(orderProduct);
        }
      });
      
      return mergedProducts;
    }
    return catalogProducts;
  }, [productsResponse, selectedOrder]);

  // Fetch orders for the selected supplier
  const { data: ordersResponse, isLoading: isLoadingOrders } = useQuery({
    queryKey: ["orders", formData.supplierId],
    queryFn: async () => {
      if (!formData.supplierId) return null;
      const response = await orderService.getOrders({ supplierId: formData.supplierId, limit: 100 });
      return response;
    },
    enabled: !!formData.supplierId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  const orders = useMemo(() => {
    if (!ordersResponse) return [];
    // Backend returns OrderListResponseDto with items property
    if ("items" in ordersResponse && Array.isArray(ordersResponse.items)) {
      return ordersResponse.items;
    }
    return [];
  }, [ordersResponse]);

  // Load bill data if editing
  const { data: bill, isLoading: isLoadingBill } = useQuery({
    queryKey: ["bill", billId],
    queryFn: async () => {
      if (!billId) return null;
      return await billService.getBillById(billId);
    },
    enabled: !!billId,
    staleTime: 5 * 60 * 1000,
  });

  // Pre-fill form from purchase order when orderId is in URL
  useEffect(() => {
    if (selectedOrder && !billId && !bill) {
      // Set supplier and order ID
      setFormData((prev) => ({
        ...prev,
        supplierId: selectedOrder.supplierId,
        orderId: selectedOrder.id,
      }));

      // Pre-fill items from purchase order (only if items are empty)
      if (selectedOrder.items && selectedOrder.items.length > 0 && items.length === 0) {
        setItems(
          selectedOrder.items.map((item) => ({
            productId: item.productId, // productId is always present in the response
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: 0,
            taxRate: 0,
            amount: item.totalPrice,
            description: "",
          }))
        );
      }
    }
  }, [selectedOrder, billId, bill, items.length]);

  // Update form when bill loads
  useEffect(() => {
    if (bill) {
      setFormData({
        supplierId: bill.supplierId,
        orderId: bill.orderId || "",
        billNumber: bill.billNumber,
        billDate: bill.billDate.split("T")[0],
        dueDate: bill.dueDate ? bill.dueDate.split("T")[0] : "",
        paymentTerms: bill.paymentTerms || "",
        subject: bill.subject || "",
        taxExclusive: bill.taxExclusive,
        discount: bill.discount || 0,
        adjustment: bill.adjustment || 0,
        notes: bill.notes || "",
        customerNotes: bill.customerNotes || "",
        termsConditions: bill.termsConditions || "",
      });
      setItems(
        bill.items.map((item) => ({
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
  }, [bill]);

  // Calculate totals
  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => {
      const itemSubtotal = item.unitPrice * item.quantity - (item.discount || 0);
      return sum + itemSubtotal;
    }, 0);
    const discount = formData.discount || 0;
    const adjustment = formData.adjustment || 0;
    const total = subtotal - discount + adjustment;
    return {
      subtotal,
      discount,
      adjustment,
      total,
    };
  }, [items, formData.discount, formData.adjustment]);

  // Validation
  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.supplierId) {
      newErrors.supplierId = "Vendor is required";
    }

    if (!formData.billDate) {
      newErrors.billDate = "Bill date is required";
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
    mutationFn: (data: CreateBillData) => billService.createBill(data),
    onMutate: async (newBillData) => {
      await queryClient.cancelQueries({ queryKey: ["bills"] });
      const previousBills = queryClient.getQueryData<any>(["bills", {}]);

      if (previousBills) {
        const optimisticBill = {
          id: `temp-${Date.now()}`,
          billNumber: newBillData.billNumber || "Creating...",
          supplierId: newBillData.supplierId,
          status: "UNPAID" as const,
          billDate: newBillData.billDate,
          dueDate: newBillData.dueDate || null,
          totalAmount: totals.total,
          paidAmount: 0,
          items: newBillData.items.map((item) => ({
            id: `temp-${Date.now()}`,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            amount: item.quantity * item.unitPrice,
          })),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        queryClient.setQueryData(["bills", {}], {
          ...previousBills,
          bills: [optimisticBill, ...(previousBills.bills || [])],
          total: (previousBills.total || 0) + 1,
        });
      }

      return { previousBills };
    },
    onError: (error: any, newBillData, context) => {
      // Rollback optimistic update
      if (context?.previousBills) {
        queryClient.setQueryData(["bills", {}], context.previousBills);
      }
      
      // Handle error display
      console.error("Create bill error:", error);
      console.error("Error response:", error?.response?.data);
      console.error("Error status:", error?.response?.status);
      console.error("Bill data sent:", JSON.stringify(newBillData, null, 2));
      
      const errorResponse = error?.response?.data;
      const status = error?.response?.status;
      const errorMessage = errorResponse?.message || error?.message || "Failed to create bill";
      
      if (status === 400 && errorResponse) {
        // Handle specific business logic errors
        if (typeof errorMessage === 'string') {
          // Check for duplicate bill number error
          if (errorMessage.includes('already exists') && errorMessage.includes('Bill number')) {
            // Extract the bill number from the error message
            const billNumberMatch = errorMessage.match(/Bill number "([^"]+)"/);
            const existingBillNumber = billNumberMatch ? billNumberMatch[1] : null;
            
            setErrors({ 
              billNumber: `Bill number "${existingBillNumber || 'this number'}" is already in use. Please use a different number or leave it blank to auto-generate.`,
            });
            
            // Set general error with link to existing bill
            setGeneralError(
              <div className="space-y-2">
                <p>This bill number is already taken. Please change it or leave it blank for auto-generation.</p>
                {existingBillNumber && (
                  <p className="text-sm">
                    <button
                      type="button"
                      className="text-primary hover:underline font-medium"
                      onClick={(e) => {
                        e.preventDefault();
                        router.push(`/purchases/bills?search=${encodeURIComponent(existingBillNumber)}`);
                      }}
                    >
                      View existing bill with this number →
                    </button>
                  </p>
                )}
              </div>
            );
            
            // Clear the bill number field to allow auto-generation
            setFormData((prev) => ({ ...prev, billNumber: "" }));
            return;
          }
          
          // Handle other specific errors
          if (errorMessage.includes('not found')) {
            if (errorMessage.includes('Supplier')) {
              setErrors({ supplierId: "The selected supplier was not found. Please select a different supplier." });
            } else if (errorMessage.includes('Order')) {
              setErrors({ orderId: "The selected purchase order was not found. Please select a different order." });
            } else if (errorMessage.includes('Product')) {
              const productMatch = errorMessage.match(/Products not found: (.*)/);
              setErrors({ 
                items: productMatch 
                  ? `Some products are no longer available: ${productMatch[1]}. Please update the items.`
                  : "Some products in the bill are no longer available. Please update the items."
              });
            } else {
              setGeneralError(errorMessage);
            }
            return;
          }
        }
        
        // Handle validation errors from class-validator
        if (Array.isArray(errorResponse.message)) {
          const validationErrors: Record<string, string> = {};
          errorResponse.message.forEach((err: any) => {
            if (err.property) {
              // Handle nested properties like items[0].quantity -> item_0_quantity
              let errorKey = err.property;
              if (errorKey.includes('items[')) {
                // Convert items[0].quantity to item_0_quantity
                errorKey = errorKey.replace(/items\[(\d+)\]\./g, 'item_$1_');
              } else if (errorKey.includes('.')) {
                errorKey = errorKey.replace(/\./g, '_');
              }
              
              const errorMessage = err.constraints
                ? (Object.values(err.constraints)[0] as string)
                : "Invalid value";
              
              validationErrors[errorKey] = errorMessage;
            }
          });
          
          // Also set general error with summary
          if (Object.keys(validationErrors).length > 0) {
            setGeneralError(`Validation failed: ${Object.keys(validationErrors).length} error(s)`);
          }
          
          setErrors(validationErrors);
        } else if (typeof errorMessage === 'string') {
          setGeneralError(errorMessage);
        } else {
          setGeneralError("Validation failed. Please check the form fields.");
        }
      } else if (errorResponse?.message) {
        setGeneralError(errorResponse.message);
      } else {
        setGeneralError(error?.message || "Failed to create bill. Please try again.");
      }
    },
    onSuccess: (createdBill) => {
      if (createdBill && createdBill.id) {
        queryClient.setQueryData(["bill", createdBill.id], createdBill);
        queryClient.invalidateQueries({ 
          queryKey: ["bills"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/purchases/bills/${createdBill.id}`);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: Partial<CreateBillData>) => {
      if (!billId) throw new Error("Bill ID is required for update");
      return billService.updateBill(billId, data);
    },
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: ["bill", billId] });
      const previousBill = queryClient.getQueryData<any>(["bill", billId]);

      if (previousBill) {
        queryClient.setQueryData(["bill", billId], {
          ...previousBill,
          ...newData,
          totalAmount: totals.total,
          updatedAt: new Date().toISOString(),
        });
      }

      return { previousBill };
    },
    onError: (error: any, newData, context) => {
      // Rollback optimistic update
      if (context?.previousBill) {
        queryClient.setQueryData(["bill", billId], context.previousBill);
      }
      
      // Handle error display
      console.error("Update bill error:", error);
      const errorResponse = error?.response?.data;
      const errorMessage = errorResponse?.message || error?.message || "Failed to update bill";
      
      // Handle duplicate bill number error for updates
      if (typeof errorMessage === 'string' && errorMessage.includes('already exists') && errorMessage.includes('Bill number')) {
        const billNumberMatch = errorMessage.match(/Bill number "([^"]+)"/);
        const existingBillNumber = billNumberMatch ? billNumberMatch[1] : null;
        
        setErrors({ 
          billNumber: `Bill number "${existingBillNumber || 'this number'}" is already in use. Please use a different number.`,
          general: "This bill number is already taken. Please change it."
        });
        return;
      }
      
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
          setGeneralError(errorMessage);
        }
      } else {
        setGeneralError(error?.message || "Failed to update bill");
      }
    },
    onSuccess: (updatedBill) => {
      if (updatedBill && updatedBill.id) {
        queryClient.setQueryData(["bill", billId], updatedBill);
        queryClient.invalidateQueries({ 
          queryKey: ["bills"],
          refetchType: "active",
        });
        onSuccess?.();
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push(`/purchases/bills/${billId}`);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["bill", billId] });
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingBill;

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

  const handleItemChange = useCallback((index: number, field: keyof BillItemForm, value: any) => {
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

  // Load items from order when order is selected (either from dropdown or URL)
  // This handles the case when user selects an order from the dropdown after initial load
  useEffect(() => {
    const orderIdToUse = formData.orderId || initialOrderId;
    // Skip if we already handled this via the selectedOrder effect (initialOrderId case)
    if (orderIdToUse && !initialOrderId) {
      // Use selectedOrder from URL query if available, otherwise find from orders list
      const orderToUse = selectedOrder || (orders.length > 0 ? orders.find((o) => o.id === orderIdToUse) : null);
      
      if (orderToUse && orderToUse.items && orderToUse.items.length > 0) {
        // Only auto-populate if items list is empty (don't overwrite user's work)
        if (items.length === 0) {
          setItems(
            orderToUse.items.map((item) => ({
              productId: item.productId, // productId is always present in the response
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discount: 0,
              taxRate: 0,
              amount: item.totalPrice,
              description: "",
            }))
          );
        }
        // Also set payment terms from vendor if available
        const selectedSupplier = suppliers.find((s) => s.id === formData.supplierId || s.id === orderToUse.supplierId);
        if (selectedSupplier?.paymentTerms && !formData.paymentTerms) {
          handleChange("paymentTerms", selectedSupplier.paymentTerms);
        }
      }
    }
  }, [formData.orderId, initialOrderId, selectedOrder, orders, formData.supplierId, suppliers, items.length]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      if (!validate()) {
        return;
      }

      setErrors({});
      setGeneralError(null);

      // Validate items have productId before submitting
      const itemsWithMissingProducts = items.filter((item) => !item.productId || item.productId.trim() === "");
      if (itemsWithMissingProducts.length > 0) {
        setErrors({ 
          items: "All items must have a product selected",
          ...itemsWithMissingProducts.reduce((acc, _, index) => {
            const itemIndex = items.findIndex((item) => !item.productId || item.productId.trim() === "");
            if (itemIndex !== -1) {
              acc[`item_${itemIndex}_productId`] = "Product is required";
            }
            return acc;
          }, {} as Record<string, string>),
        });
        return;
      }

      // Clean up form data - remove empty strings for optional fields
      // Ensure proper types: quantity must be integer, prices must be numbers
      const billData: CreateBillData = {
        supplierId: formData.supplierId.trim(),
        ...(formData.orderId?.trim() && { orderId: formData.orderId.trim() }),
        ...(formData.billNumber?.trim() && { billNumber: formData.billNumber.trim() }),
        billDate: formData.billDate,
        ...(formData.dueDate?.trim() && { dueDate: formData.dueDate.trim() }),
        ...(formData.paymentTerms?.trim() && { paymentTerms: formData.paymentTerms.trim() }),
        ...(formData.subject?.trim() && { subject: formData.subject.trim() }),
        taxExclusive: formData.taxExclusive,
        items: items
          .filter((item) => item.productId && item.productId.trim() !== "") // Filter out items without products
          .map((item) => {
            const quantity = Math.max(1, Math.floor(Number(item.quantity))); // Ensure integer, minimum 1
            const unitPrice = Math.max(0, Number(Number(item.unitPrice).toFixed(2))); // Ensure number with max 2 decimal places, minimum 0
            
            const itemData: any = {
              productId: item.productId.trim(),
              quantity: quantity,
              unitPrice: unitPrice,
            };
            // Only include optional fields if they have values
            if (item.discount && Number(item.discount) > 0) {
              itemData.discount = Number(Number(item.discount).toFixed(2));
            }
            if (item.taxRate && Number(item.taxRate) > 0) {
              itemData.taxRate = Number(Number(item.taxRate).toFixed(2));
            }
            if (item.description?.trim()) {
              itemData.description = item.description.trim();
            }
            return itemData;
          }),
        // Only include optional fields if they have values
        ...(formData.discount && Number(formData.discount) > 0 && { discount: Number(Number(formData.discount).toFixed(2)) }),
        ...(formData.adjustment && Number(formData.adjustment) !== 0 && { adjustment: Number(Number(formData.adjustment).toFixed(2)) }),
        ...(formData.notes?.trim() && { notes: formData.notes.trim() }),
        ...(formData.customerNotes?.trim() && { customerNotes: formData.customerNotes.trim() }),
        ...(formData.termsConditions?.trim() && { termsConditions: formData.termsConditions.trim() }),
      };

      // Final validation - ensure we have at least one item after filtering
      if (billData.items.length === 0) {
        setErrors({ items: "At least one item with a product is required" });
        return;
      }

      console.log("Submitting bill data:", JSON.stringify(billData, null, 2));

      if (billId) {
        await updateMutation.mutateAsync(billData);
      } else {
        await createMutation.mutateAsync(billData);
      }
    },
    [formData, items, validate, billId, createMutation, updateMutation]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading bill...</div>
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
              {billId ? "Edit Bill" : "New Bill"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {billId ? "Update bill information" : "Create a new bill for vendor purchases"}
            </p>
          </div>
          {step === "bills" && (
            <div className="bg-primary/10 border-l-4 border-primary rounded-lg p-4 shadow-sm">
              <p className="text-sm text-foreground">
                <strong className="text-primary">Great!</strong> You're setting up your purchase module. Create your first bill to track accounts payable.
              </p>
            </div>
          )}
        </div>
      </div>

      {(errors.general || generalError) && (
        <div className="bg-error/10 border-l-4 border-error rounded-lg p-4 shadow-sm">
          <div className="text-sm text-error font-medium">
            {generalError || (errors.general && <p>{errors.general}</p>)}
          </div>
        </div>
      )}

      {/* Connection Summary */}
      {formData.supplierId && (
        <div className="bg-info/10 border-l-4 border-info rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-1">Bill Connection</p>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>
                  <span className="font-medium">Vendor:</span>{" "}
                  {suppliers.find((s) => s.id === formData.supplierId)?.displayName || "Loading..."}
                </p>
                {(formData.orderId || initialOrderId) && (
                  <p>
                    <span className="font-medium">Purchase Order:</span>{" "}
                    {selectedOrder?.orderNumber || 
                     orders.find((o) => o.id === (formData.orderId || initialOrderId))?.orderNumber || 
                     "Loading..."}
                  </p>
                )}
                {!formData.orderId && !initialOrderId && (
                  <p className="text-info">
                    💡 Tip: Link a purchase order to auto-populate items and track the relationship
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bill Information */}
      <div className="relative">
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-primary/60 via-primary/40 to-transparent rounded-full"></div>
        <div className="bg-gradient-primary/30 border border-primary/10 rounded-lg p-6">
          <FormSection 
            title="Bill Information" 
            description="Connect this bill to a vendor and optionally link it to a purchase order"
            className="border-none p-0" 
            required
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Vendor" required error={errors.supplierId}>
                <select
                  id="supplierId"
                  value={formData.supplierId}
                  onChange={(e) => {
                    handleChange("supplierId", e.target.value);
                    // Clear order selection when vendor changes
                    handleChange("orderId", "");
                  }}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting || isLoadingSuppliers}
                >
                  <option value="">
                    {isLoadingSuppliers ? "Loading vendors..." : "Select a Vendor"}
                  </option>
                  {suppliers.length === 0 && !isLoadingSuppliers && (
                    <option value="" disabled>No vendors found. Create a vendor first.</option>
                  )}
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.displayName}
                      {supplier.companyName && ` (${supplier.companyName})`}
                    </option>
                  ))}
                </select>
                {suppliers.length === 0 && !isLoadingSuppliers && (
                  <p className="text-xs text-muted-foreground mt-1">
                    <a href="/purchases/vendors/new" className="text-primary hover:underline">
                      Create a vendor
                    </a> to get started
                  </p>
                )}
              </FormField>

              <FormField label="Purchase Order" error={errors.orderId}>
                <select
                  id="orderId"
                  value={formData.orderId}
                  onChange={(e) => handleChange("orderId", e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={isSubmitting || !formData.supplierId || isLoadingOrders}
                >
                  <option value="">
                    {!formData.supplierId
                      ? "Select a vendor first"
                      : isLoadingOrders
                      ? "Loading purchase orders..."
                      : "Select a Purchase Order (Optional)"}
                  </option>
                  {orders.length === 0 && formData.supplierId && !isLoadingOrders && (
                    <option value="" disabled>No purchase orders found for this vendor</option>
                  )}
                  {orders.map((order) => (
                    <option key={order.id} value={order.id}>
                      {order.orderNumber} - ${order.totalAmount.toFixed(2)} ({order.status})
                    </option>
                  ))}
                </select>
                {formData.supplierId && orders.length === 0 && !isLoadingOrders && (
                  <p className="text-xs text-muted-foreground mt-1">
                    No purchase orders found.{" "}
                    <a 
                      href={`/purchases/orders/new?supplierId=${formData.supplierId}`} 
                      className="text-primary hover:underline"
                    >
                      Create a purchase order
                    </a> for this vendor
                  </p>
                )}
                {formData.supplierId && orders.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Selecting a purchase order will auto-populate items
                  </p>
                )}
              </FormField>

              <FormField label="Bill Number" error={errors.billNumber}>
                <input
                  type="text"
                  id="billNumber"
                  value={formData.billNumber}
                  onChange={(e) => {
                    handleChange("billNumber", e.target.value);
                    // Clear error when user starts typing
                    if (errors.billNumber) {
                      setErrors((prev) => {
                        const newErrors = { ...prev };
                        delete newErrors.billNumber;
                        return newErrors;
                      });
                    }
                  }}
                  className={cn(
                    "w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2",
                    errors.billNumber 
                      ? "border-error focus:ring-error/40" 
                      : "border-border focus:ring-primary"
                  )}
                  placeholder="Auto-generated if left empty"
                  disabled={isSubmitting}
                />
                {!errors.billNumber && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Leave blank to auto-generate a unique bill number
                  </p>
                )}
              </FormField>

              <FormField label="Bill Date" required error={errors.billDate}>
                <input
                  type="date"
                  id="billDate"
                  value={formData.billDate}
                  onChange={(e) => handleChange("billDate", e.target.value)}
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
                  min={formData.billDate}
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
                  {formData.supplierId && (() => {
                    const selectedSupplier = suppliers.find((s) => s.id === formData.supplierId);
                    if (selectedSupplier?.paymentTerms && !PAYMENT_TERMS.includes(selectedSupplier.paymentTerms)) {
                      return (
                        <option key={selectedSupplier.paymentTerms} value={selectedSupplier.paymentTerms}>
                          {selectedSupplier.paymentTerms} (from vendor)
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
                {formData.supplierId && (() => {
                  const selectedSupplier = suppliers.find((s) => s.id === formData.supplierId);
                  if (selectedSupplier?.paymentTerms && !formData.paymentTerms) {
                    return (
                      <p className="text-xs text-muted-foreground mt-1">
                        Vendor default: <span className="font-medium">{selectedSupplier.paymentTerms}</span>
                      </p>
                    );
                  }
                  return null;
                })()}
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
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-accent/60 via-accent/40 to-transparent rounded-full"></div>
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
                      <select
                        value={item.productId}
                        onChange={(e) => handleItemChange(index, "productId", e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        disabled={isSubmitting}
                      >
                        <option value="">Select Product</option>
                        {products.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name} ({product.sku})
                          </option>
                        ))}
                      </select>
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
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-info/60 via-info/40 to-transparent rounded-full"></div>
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
        <div className="absolute -left-1 top-0 bottom-0 w-1 bg-gradient-to-b from-secondary/50 via-secondary/30 to-transparent rounded-full"></div>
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
                  placeholder="Will be displayed on bill"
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
              disabled={isSubmitting}
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-glow-primary/50 transition-all duration-200 min-w-[140px]"
            >
              {isSubmitting ? "Saving..." : billId ? "Update Bill" : "Create Bill"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

