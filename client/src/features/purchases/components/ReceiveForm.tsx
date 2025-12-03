/**
 * Purchase Receive Form Component
 * Clean, minimal form for creating purchase receives
 * Based on Zoho Inventory design
 */

"use client";

import { useRef, useMemo, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Trash2, Upload, Loader2, AlertTriangle, CheckCircle2, Circle, Info, Package, ShoppingCart, Camera, MapPin } from "lucide-react";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useUnsavedChanges } from "@/hooks";
import { useReceiveForm } from "../hooks/useReceiveForm";
import ProductSelector from "@/features/items/components/ProductSelector";
import BarcodeScanner from "@/components/medical/BarcodeScanner";
import type { BarcodeData } from "@/features/items/types/medical";

export interface ReceiveFormProps {
  receiveId?: string;
  initialProductId?: string; // Pre-fill product when coming from item inventory page
  initialOrderId?: string; // Pre-fill order when coming from purchase order
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface ReceiveItemLotForm {
  clientId: string;
  lotNumber: string;
  expiryDate: string;
  quantity: number;
  manufacturerLotNumber: string;
  serialNumbersInput: string;
}

interface ReceiveItemForm {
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

export default function ReceiveForm({ receiveId, initialProductId, initialOrderId, onSuccess, onCancel }: ReceiveFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const formRef = useRef<HTMLFormElement>(null);
  const [barcodeScannerState, setBarcodeScannerState] = useState<{
    itemIndex: number;
    lotIndex: number;
    field?: "lotNumber" | "expiryDate" | "serialNumbers";
  } | null>(null);
  const [newlyAddedLotId, setNewlyAddedLotId] = useState<string | null>(null);
  const [highlightedLotId, setHighlightedLotId] = useState<string | null>(null);
  const previousLotCountsRef = useRef<Map<number, number>>(new Map());
  const lotInputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  // Use the enterprise-grade hook for all form logic
  const {
    mode,
    setMode,
    formData,
    setFormData,
    items,
    setItems,
    selectedSupplierId,
    setSelectedSupplierId,
    suppliers,
    orders,
    locations,
    defaultLocation,
    selectedOrder,
    isLoadingSuppliers,
    isLoadingOrders,
    isLoadingLocations,
    isLoadingOrder,
    isLoadingReceive,
    errors,
    validate,
    handleSubmit,
    handleItemQuantityChange,
    handleItemCostChange,
    handleItemLocationChange,
    handleAddItem,
    handleRemoveItem,
    handleAddLot,
    handleRemoveLot,
    handleLotFieldChange,
    isSubmitting,
    isLoading,
    initialProduct,
  } = useReceiveForm({
    receiveId,
    initialProductId,
    initialOrderId,
    onSuccess,
    onCancel,
    returnTo: returnTo || undefined,
  });

  // Track when new lots are added and trigger animations
  // This must be after useReceiveForm hook so items is defined
  // Using ref for previousLotCounts to avoid infinite loop (refs don't trigger re-renders)
  useEffect(() => {
    if (!items || items.length === 0) {
      // Reset previous counts when items are cleared
      previousLotCountsRef.current.clear();
      return;
    }
    
    items.forEach((item, itemIndex) => {
      const currentCount = item.lots.length;
      const previousCount = previousLotCountsRef.current.get(itemIndex) || 0;
      
      if (currentCount > previousCount) {
        // A new lot was added
        const newLot = item.lots[currentCount - 1];
        if (newLot) {
          setNewlyAddedLotId(newLot.clientId);
          setHighlightedLotId(newLot.clientId);
          
          // Auto-focus lot number input after animation
          setTimeout(() => {
            const input = lotInputRefs.current.get(`${itemIndex}-${newLot.clientId}-lotNumber`);
            if (input) {
              input.focus();
              input.select();
            }
            // Remove highlight after 2 seconds
            setTimeout(() => {
              setHighlightedLotId(null);
            }, 2000);
          }, 300);
        }
      }
      
      // Update previous count in ref (doesn't trigger re-render)
      previousLotCountsRef.current.set(itemIndex, currentCount);
    });
    
    // Clean up: remove entries for items that no longer exist
    const currentItemIndices = new Set(items.map((_, idx) => idx));
    previousLotCountsRef.current.forEach((_, itemIndex) => {
      if (!currentItemIndices.has(itemIndex)) {
        previousLotCountsRef.current.delete(itemIndex);
      }
    });
  }, [items]); // Only depend on items, not previousLotCounts

  const lotAllocationStatus = useMemo(() => {
    return items.map((item) => {
      const totalAllocated = item.lots.reduce((sum, lot) => sum + (lot.quantity || 0), 0);
      const hasLotNumberForAll = item.lots.every((lot) => !!lot.lotNumber.trim());
      const hasPositiveLotQuantities = item.lots.every((lot) => lot.quantity > 0);
      const isQuantityMatch = item.quantityToReceive === totalAllocated;
      const remaining = Math.max(0, item.quantityToReceive - totalAllocated);
      const isFullyAllocated = remaining === 0 && item.lots.length > 0;
      return {
        totalAllocated,
        totalRequired: item.quantityToReceive,
        remaining,
        isQuantityMatch,
        hasLotNumberForAll,
        hasPositiveLotQuantities,
        isFullyAllocated,
        isComplete:
          item.quantityToReceive > 0 &&
          item.lots.length > 0 &&
          isQuantityMatch &&
          hasLotNumberForAll &&
          hasPositiveLotQuantities &&
          !!(item.locationId || formData.locationId),
      };
    });
  }, [items, formData.locationId]);

  // Handle barcode scan for lot fields
  const handleBarcodeScanForLot = (data: BarcodeData) => {
    if (!barcodeScannerState) return;

    const { itemIndex, lotIndex, field } = barcodeScannerState;
    const lot = items[itemIndex]?.lots[lotIndex];
    if (!lot) return;

    // Auto-populate based on barcode data
    if (data.lotNumber && (field === "lotNumber" || !field)) {
      handleLotFieldChange(itemIndex, lotIndex, "lotNumber", data.lotNumber);
    }
    if (data.expiryDate && (field === "expiryDate" || !field)) {
      handleLotFieldChange(itemIndex, lotIndex, "expiryDate", data.expiryDate);
    }
    if (data.serialNumber && (field === "serialNumbers" || !field)) {
      const current = lot.serialNumbersInput || "";
      const newValue = current ? `${current},${data.serialNumber}` : data.serialNumber;
      handleLotFieldChange(itemIndex, lotIndex, "serialNumbersInput", newValue);
    }
    if (data.lotNumber && !field) {
      // If no specific field, populate all available fields
      handleLotFieldChange(itemIndex, lotIndex, "lotNumber", data.lotNumber);
    }

    // Close scanner after successful scan
    setBarcodeScannerState(null);
  };
  // Scroll to error helper
  const scrollToError = (errorKey: string | null) => {
    if (!errorKey || !formRef.current) return;
    const target = formRef.current.querySelector<HTMLElement>(`[data-error-key="${errorKey}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      if (typeof target.focus === "function") {
        target.focus({ preventScroll: true });
      }
    }
  };

  // Handle submit with error scrolling
  const handleSubmitWithScroll = async (e: React.FormEvent) => {
    setHasAttemptedSubmit(true);
    const validationResult = validate();
    if (!validationResult.isValid && validationResult.firstErrorKey) {
      scrollToError(validationResult.firstErrorKey);
    }
    await handleSubmit(e);
  };

  const checklistSteps = useMemo(
    () => [
      {
        label: mode === "po_based" ? "Select vendor & purchase order" : "Select products",
        description:
          mode === "po_based"
            ? selectedSupplierId
              ? formData.orderId
                ? "Order linked"
                : "Choose an order for this receive"
              : "Pick the vendor first"
            : items.length > 0
              ? `${items.length} item(s) selected`
              : "Add products to receive",
        completed: mode === "po_based" ? !!selectedSupplierId && !!formData.orderId : items.length > 0,
      },
      {
        label: "Confirm receive location",
        description: formData.locationId ? "Location set" : "Location is required",
        completed: !!formData.locationId,
      },
      {
        label: "Allocate lots & quantities",
        description:
          items.length === 0
            ? "Loaded from the purchase order"
            : lotAllocationStatus.every((status) => status.isComplete)
              ? "All items reconciled"
              : "Every item must have location + lot split",
        completed: items.length > 0 && lotAllocationStatus.every((status) => status.isComplete),
      },
    ],
    [selectedSupplierId, formData.orderId, formData.locationId, items.length, lotAllocationStatus]
  );

  // Track if form submission has been attempted (for showing validation summary)
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  // Unsaved changes guard: mark dirty when an order is selected, items exist,
  // or core receive fields have been modified.
  const isDirty =
    !!formData.orderId ||
    !!formData.locationId ||
    !!formData.notes ||
    items.length > 0;

  const { confirmIfUnsaved } = useUnsavedChanges({
    isDirty: !isSubmitting && isDirty,
    message:
      "You have an in-progress receive. If you leave this page, your changes will be lost.",
  });
  const nonSubmitErrorKeys = useMemo(() => Object.keys(errors).filter((key) => key !== "submit"), [errors]);
  const showValidationSummary = hasAttemptedSubmit && nonSubmitErrorKeys.length > 0;
  const primaryValidationMessage = showValidationSummary ? errors[nonSubmitErrorKeys[0]] : null;

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-foreground mb-2">
            {receiveId ? "Edit Purchase Receive" : "New Purchase Receive"}
          </h1>
          <p className="text-muted-foreground">
            {mode === "po_based"
              ? "Record goods received from a purchase order"
              : initialProduct
              ? `Receiving stock for ${initialProduct.name}`
              : "Record goods received directly (without purchase order)"}
          </p>
          {initialProduct && mode === "direct" && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-1.5 text-sm text-primary">
              <Package className="h-4 w-4" />
              <span>Product pre-filled: <strong>{initialProduct.name}</strong></span>
            </div>
          )}
        </div>
        {returnTo && (
          <Button
            variant="outline"
            onClick={() => {
              if (!confirmIfUnsaved()) return;
              router.push(returnTo);
            }}
          >
            Back to Setup
          </Button>
        )}
      </div>

      {/* Mode Selection */}
      {!receiveId && (
        <div className="rounded-xl border border-border/60 bg-background/80 p-4">
          <div className="flex items-center gap-4">
            <span className="text-sm font-semibold text-muted-foreground">Receive Mode:</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode("po_based");
                  setFormData((prev) => ({ ...prev, orderId: "" }));
                  // Only clear items if not pre-filled with initialProductId
                  if (!initialProductId) {
                    setItems([]);
                  }
                }}
                disabled={!!initialProductId}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors text-sm font-medium",
                  mode === "po_based"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-muted",
                  initialProductId && "opacity-50 cursor-not-allowed"
                )}
              >
                <ShoppingCart className="h-4 w-4" />
                From Purchase Order
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("direct");
                  setFormData((prev) => ({ ...prev, orderId: "" }));
                  // Only clear items if not pre-filled with initialProductId
                  if (!initialProductId) {
                    setItems([]);
                  }
                }}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors text-sm font-medium",
                  mode === "direct"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-muted"
                )}
              >
                <Package className="h-4 w-4" />
                Direct Receive
              </button>
            </div>
            <div className="flex-1" />
            {mode === "direct" && (
              <p className="text-xs text-muted-foreground">
                Add stock to products from the catalog without a purchase order
              </p>
            )}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border/60 bg-background/80 p-4 flex flex-col gap-3">
        <p className="text-sm font-semibold text-muted-foreground">Receiving Checklist</p>
        <div className="grid gap-3 md:grid-cols-3">
          {checklistSteps.map((step, index) => (
            <div
              key={step.label}
              className={cn(
                "flex items-start gap-3 rounded-lg border px-3 py-2 text-sm",
                step.completed ? "border-emerald-200 bg-emerald-50/60" : "border-border/70 bg-muted/40"
              )}
            >
              {step.completed ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              )}
              <div>
                <p className="font-medium">{step.label}</p>
                <p className="text-xs text-muted-foreground">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showValidationSummary && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 flex gap-3 text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold">Review required before saving</p>
            <p className="text-xs text-muted-foreground">
              {primaryValidationMessage ||
                "Ensure each item has a location, a matching lot breakdown, and all required fields are complete."}
            </p>
          </div>
        </div>
      )}

      <div className="relative">
        {isSubmitting && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-2xl bg-background/70 backdrop-blur-sm">
            <Loader2 className="h-5 w-5 animate-spin text-primary mb-2" />
            <p className="text-sm font-medium text-muted-foreground">Saving receive…</p>
          </div>
        )}

        <form
          ref={formRef}
          onSubmit={handleSubmitWithScroll}
          className={cn("space-y-6 rounded-2xl", isSubmitting && "pointer-events-none opacity-60")}
        >
          {/* Basic Information */}
          <FormSection
            title="Receive Information"
            description={
              mode === "po_based"
                ? "Select the purchase order and receive details"
                : "Select products and receive details"
            }
          >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {mode === "po_based" && (
              <>
                <FormField label="Vendor Name" htmlFor="vendor">
                  <select
                    id="vendor"
                    value={selectedSupplierId}
                    onChange={(e) => {
                      setSelectedSupplierId(e.target.value);
                      setFormData((prev) => ({ ...prev, orderId: "" }));
                      setItems([]);
                    }}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={isSubmitting || isLoadingSuppliers}
                  >
                    <option value="">Select a Vendor</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.displayName}
                      </option>
                    ))}
                  </select>
                  {suppliers.length === 0 && !isLoadingSuppliers && (
                    <p className="text-xs text-muted-foreground mt-1">
                      No vendors yet.{" "}
                      <Link href="/purchases/vendors/new" className="text-primary hover:underline">
                        Create a vendor
                      </Link>
                    </p>
                  )}
                </FormField>

                <FormField label="Purchase Order#" htmlFor="orderId" required>
                  <select
                    id="orderId"
                    data-error-key="orderId"
                    value={formData.orderId}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, orderId: e.target.value }));
                      setItems([]);
                    }}
                    className={cn(
                      "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                      errors.orderId && "border-error focus:ring-error/40"
                    )}
                    aria-invalid={!!errors.orderId}
                    disabled={isSubmitting || isLoadingOrders || !selectedSupplierId}
                    required
                  >
                    <option value="">Select a Purchase Order</option>
                    {orders.map((order) => (
                      <option key={order.id} value={order.id}>
                        {order.orderNumber} - {order.supplier?.displayName || ""} ({order.status})
                      </option>
                    ))}
                  </select>
                  {errors.orderId && (
                    <p className="text-xs text-error mt-1">{errors.orderId}</p>
                  )}
                  {selectedSupplierId && orders.length === 0 && !isLoadingOrders && (
                    <p className="text-xs text-muted-foreground mt-1">
                      No orders for this vendor.{" "}
                      <Link href="/purchases/orders/new" className="text-primary hover:underline">
                        Create a purchase order
                      </Link>
                    </p>
                  )}
                </FormField>
              </>
            )}

            <FormField label="Received Date" htmlFor="receiveDate" required>
              <input
                type="date"
                id="receiveDate"
                data-error-key="receiveDate"
                value={formData.receiveDate}
                onChange={(e) => setFormData({ ...formData, receiveDate: e.target.value })}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  errors.receiveDate && "border-error focus:ring-error/40"
                )}
                aria-invalid={!!errors.receiveDate}
                disabled={isSubmitting}
                required
              />
              {errors.receiveDate && (
                <p className="text-xs text-error mt-1">{errors.receiveDate}</p>
              )}
            </FormField>

            <FormField 
              label="Receive Location" 
              htmlFor="locationId" 
              required
              hint="Default location for all items. You can override this for individual items below."
            >
              <select
                id="locationId"
                data-error-key="locationId"
                value={formData.locationId}
                onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
                className={cn(
                  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  errors.locationId && "border-error focus:ring-error/40"
                )}
                aria-invalid={!!errors.locationId}
                disabled={isSubmitting || isLoadingLocations}
                required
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
              {errors.locationId && <p className="text-xs text-error mt-1">{errors.locationId}</p>}
              {locations.length === 0 && !isLoadingLocations && (
                <p className="text-xs text-muted-foreground mt-1">
                  No locations found.{" "}
                  <Link href="/locations/new" className="text-primary hover:underline">
                    Create a location
                  </Link>{" "}
                  to receive inventory.
                </p>
              )}
            </FormField>
          </div>
        </FormSection>

        {/* Items Table */}
        {(mode === "po_based" ? selectedOrder : true) && (
          <FormSection
            title="Items & Description"
            description={
              mode === "po_based"
                ? "Specify quantities received for each item"
                : initialProduct
                ? "Product pre-filled. Adjust quantity and location, then allocate lots."
                : "Select products and specify quantities to receive"
            }
          >
            <div className="space-y-6">
              {mode === "direct" && (
                <div className="flex justify-between items-center">
                  {initialProduct && items.length === 1 && (
                    <div className="text-sm text-muted-foreground">
                      <Package className="inline h-4 w-4 mr-1" />
                      Receiving stock for <strong>{initialProduct.name}</strong>
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddItem}
                    disabled={isSubmitting}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">ITEM DETAILS</th>
                      {mode === "po_based" && (
                        <>
                          <th className="text-right p-3 text-sm font-medium text-muted-foreground">ORDERED</th>
                          <th className="text-right p-3 text-sm font-medium text-muted-foreground">RECEIVED</th>
                          <th className="text-right p-3 text-sm font-medium text-muted-foreground">IN TRANSIT</th>
                        </>
                      )}
                      <th className="text-right p-3 text-sm font-medium text-muted-foreground">QUANTITY TO RECEIVE</th>
                      <th className="text-right p-3 text-sm font-medium text-muted-foreground">UNIT COST</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <span>LOCATION</span>
                          <span title="Override default location for this item. Leave empty to use the default receive location.">
                            <Info className="h-3 w-3 text-muted-foreground" />
                          </span>
                        </div>
                      </th>
                      {mode === "direct" && (
                        <th className="text-left p-3 text-sm font-medium text-muted-foreground">ACTIONS</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={`${item.productId}-${index}`} className="border-b border-border">
                        <td className="p-3 align-top">
                          {mode === "direct" ? (
                            <ProductSelector
                              value={item.productId}
                              onChange={(productId, product) => {
                                setItems((prev) => {
                                  const updated = [...prev];
                                  updated[index] = {
                                    ...updated[index],
                                    productId,
                                    productName: product?.name || "",
                                    unitPrice: product?.unitPrice || 0,
                                  };
                                  return updated;
                                });
                              }}
                              context="direct_receive"
                              locationId={formData.locationId}
                              error={errors[`item-${index}-productId`]}
                              disabled={isSubmitting}
                              preFilledProduct={
                                initialProduct && item.productId === initialProduct.id
                                  ? initialProduct
                                  : undefined
                              }
                              readOnly={
                                initialProduct && item.productId === initialProduct.id && items.length === 1
                              }
                            />
                          ) : (
                            <div>
                              <div className="font-medium text-sm">{item.productName}</div>
                              <div className="text-xs text-muted-foreground">Product ID: {item.productId}</div>
                            </div>
                          )}
                          {mode === "direct" && errors[`item-${index}-productId`] && (
                            <p className="text-xs text-error mt-1">{errors[`item-${index}-productId`]}</p>
                          )}
                        </td>
                        {mode === "po_based" && (
                          <>
                            <td className="p-3 text-right text-sm align-top">{item.quantityOrdered}</td>
                            <td className="p-3 text-right text-sm text-muted-foreground align-top">{item.quantityReceived}</td>
                            <td className="p-3 text-right text-sm text-muted-foreground align-top">{item.quantityInTransit}</td>
                          </>
                        )}
                        <td className="p-3 align-top space-y-2">
                          <div className="flex items-center justify-between text-[11px] uppercase tracking-wide text-muted-foreground">
                            <span>Qty to Receive</span>
                            <span
                              className="flex items-center gap-1 text-[11px] text-muted-foreground/80"
                              title="This amount must be fully allocated across the lots listed below."
                              role="note"
                            >
                              <Info className="h-3 w-3" />
                              Why split?
                            </span>
                          </div>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            max={mode === "po_based" ? Math.max(0, (item.quantityOrdered || 0) - (item.quantityReceived || 0)) : undefined}
                            value={item.quantityToReceive ?? ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              // Allow empty string temporarily for better UX while typing
                              if (value === "") {
                                // Set to 0 temporarily to allow clearing, but validation will catch it
                                handleItemQuantityChange(index, 0);
                              } else {
                                const numValue = parseInt(value, 10);
                                if (!isNaN(numValue) && numValue >= 0) {
                                  handleItemQuantityChange(index, numValue);
                                }
                              }
                            }}
                            data-error-key={`item-${index}-quantity`}
                            className={cn(
                              "w-full rounded-lg border border-border bg-background px-2 py-1 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary",
                              errors[`item-${index}-quantity`] && "border-error focus:ring-error/40"
                            )}
                            aria-invalid={!!errors[`item-${index}-quantity`]}
                            disabled={isSubmitting}
                            placeholder="0"
                          />
                          {lotAllocationStatus[index] && (
                            <div
                              className={cn(
                                "text-xs font-medium",
                                lotAllocationStatus[index].isQuantityMatch ? "text-emerald-600" : "text-amber-600"
                              )}
                            >
                              Lots allocated: {lotAllocationStatus[index].totalAllocated} /{" "}
                              {lotAllocationStatus[index].totalRequired}
                            </div>
                          )}
                          {errors[`item-${index}-quantity`] && (
                            <p className="text-xs text-error mt-1">{errors[`item-${index}-quantity`]}</p>
                          )}
                        </td>
                        <td className="p-3 align-top space-y-2">
                          <label className="text-[11px] uppercase tracking-wide text-muted-foreground">
                            Unit Cost
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitPrice || ""}
                            onChange={(e) =>
                              handleItemCostChange(index, parseFloat(e.target.value || "0"))
                            }
                            data-error-key={`item-${index}-unitPrice`}
                            className={cn(
                              "w-full rounded-lg border border-border bg-background px-2 py-1 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary",
                              errors[`item-${index}-unitPrice`] && "border-error focus:ring-error/40"
                            )}
                            aria-invalid={!!errors[`item-${index}-unitPrice`]}
                            disabled={isSubmitting}
                          />
                          <p className="text-xs text-muted-foreground">
                            {mode === "po_based"
                              ? "Defaulted from PO. Adjust if invoice cost changed."
                              : "Required to value this receipt."}
                          </p>
                          {errors[`item-${index}-unitPrice`] && (
                            <p className="text-xs text-error mt-1">{errors[`item-${index}-unitPrice`]}</p>
                          )}
                        </td>
                        <td className="p-3 align-top">
                          <div className="space-y-1">
                            <select
                              value={item.locationId || ""}
                              onChange={(e) => {
                                const newLocationId = e.target.value || "";
                                handleItemLocationChange(index, newLocationId);
                              }}
                              data-error-key={`item-${index}-location`}
                              className={cn(
                                "w-full rounded-lg border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
                                errors[`item-${index}-location`] && "border-error focus:ring-error/40",
                                !item.locationId && formData.locationId && "border-primary/30"
                              )}
                              aria-invalid={!!errors[`item-${index}-location`]}
                              disabled={isSubmitting || isLoadingLocations}
                            >
                              <option value="">
                                {isLoadingLocations 
                                  ? "Loading..." 
                                  : formData.locationId 
                                    ? `Use default (${locations.find(l => l.id === formData.locationId)?.name || "default"})`
                                    : "Select location"}
                              </option>
                              {locations.map((location) => (
                                <option key={location.id} value={location.id}>
                                  {location.name}
                                  {location.code ? ` (${location.code})` : ""}
                                  {location.id === formData.locationId && " (default)"}
                                </option>
                              ))}
                            </select>
                            {!item.locationId && formData.locationId && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                Using default: {locations.find(l => l.id === formData.locationId)?.name || "default location"}
                              </p>
                            )}
                            {item.locationId && item.locationId !== formData.locationId && (
                              <p className="text-xs text-primary flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                Override: {locations.find(l => l.id === item.locationId)?.name || "custom location"}
                              </p>
                            )}
                            {errors[`item-${index}-location`] && (
                              <p className="text-xs text-error mt-1">{errors[`item-${index}-location`]}</p>
                            )}
                          </div>
                        </td>
                        {mode === "direct" && (
                          <td className="p-3">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveItem(index)}
                              disabled={isSubmitting}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {items.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    {mode === "po_based" ? (
                      "Select a purchase order to load items"
                    ) : (
                      <div className="space-y-2">
                        <p>No items added yet</p>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleAddItem}
                          disabled={isSubmitting}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Product
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {items.map((item, index) => (
                <div
                  key={`lots-${item.productId}-${index}`}
                  data-error-key={`item-${index}-lots`}
                  className={cn(
                    "border border-dashed rounded-lg p-4 bg-muted/30 space-y-3",
                    errors[`item-${index}-lots`] ? "border-error/70 bg-error/5" : "border-border"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium">{item.productName} Lots</p>
                        {lotAllocationStatus[index]?.isFullyAllocated && (
                          <span className="inline-flex items-center gap-1 text-xs text-success bg-success/10 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="h-3 w-3" />
                            Complete
                          </span>
                        )}
                        {lotAllocationStatus[index] && !lotAllocationStatus[index].isFullyAllocated && (
                          <span className="text-xs text-muted-foreground">
                            ({lotAllocationStatus[index].totalAllocated} / {lotAllocationStatus[index].totalRequired} allocated)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Distribute the quantity to receive across individual lots with expiry dates.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {lotAllocationStatus[index] && lotAllocationStatus[index].remaining > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {lotAllocationStatus[index].remaining} remaining
                        </span>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          handleAddLot(index);
                          // Use useEffect to track when new lot is added
                          // We'll handle the highlighting in a useEffect that watches items
                        }}
                        disabled={isSubmitting || (lotAllocationStatus[index]?.remaining || 0) <= 0}
                        className="transition-all"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Lot
                      </Button>
                    </div>
                  </div>

                  {item.lots.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      No lots added yet. Add at least one lot for this item.
                    </p>
                  )}

                  <div className="space-y-4">
                    {item.lots.map((lot, lotIdx) => {
                      const lotId = `${index}-${lot.clientId}`;
                      const isNewlyAdded = newlyAddedLotId === lot.clientId;
                      const isHighlighted = highlightedLotId === lot.clientId;
                      const isComplete = lot.lotNumber.trim() && lot.expiryDate && lot.quantity > 0;
                      const totalAllocated = item.lots.reduce((sum, l) => sum + (l.quantity || 0), 0);
                      const remaining = item.quantityToReceive - totalAllocated;
                      
                      return (
                      <div
                        key={lot.clientId}
                        className={cn(
                          "border rounded-lg bg-background p-4 space-y-3 transition-all duration-300",
                          isHighlighted 
                            ? "border-primary shadow-lg shadow-primary/20 bg-primary/5 scale-[1.02]" 
                            : isComplete
                            ? "border-success/30 bg-success/5"
                            : "border-border"
                        )}
                        style={{
                          animation: isNewlyAdded ? "slideIn 0.3s ease-out" : undefined,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={cn(
                              "h-2 w-2 rounded-full transition-all",
                              isComplete ? "bg-success" : "bg-muted-foreground"
                            )} />
                            <p className="text-sm font-medium">
                              Lot {lotIdx + 1}
                              {isComplete && (
                                <CheckCircle2 className="h-3.5 w-3.5 inline-block ml-2 text-success" />
                              )}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveLot(index, lotIdx)}
                            disabled={isSubmitting}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        {isNewlyAdded && (
                          <div className="bg-primary/10 border border-primary/20 rounded p-2 text-xs text-primary animate-in fade-in slide-in-from-top-1">
                            ✓ Lot added! Fill in the details below.
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                          <div className="md:col-span-2">
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-medium text-muted-foreground">
                                Lot Number
                              </label>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs"
                                onClick={() => setBarcodeScannerState({ itemIndex: index, lotIndex: lotIdx, field: "lotNumber" })}
                                disabled={isSubmitting}
                                title="Scan barcode for lot number"
                              >
                                <Camera className="h-3 w-3" />
                              </Button>
                            </div>
                            <input
                              ref={(el) => {
                                if (el) {
                                  lotInputRefs.current.set(`${lotId}-lotNumber`, el);
                                } else {
                                  lotInputRefs.current.delete(`${lotId}-lotNumber`);
                                }
                              }}
                              type="text"
                              value={lot.lotNumber}
                              onChange={(e) => {
                                handleLotFieldChange(index, lotIdx, "lotNumber", e.target.value);
                                // Clear newly added flag once user starts typing
                                if (isNewlyAdded) {
                                  setNewlyAddedLotId(null);
                                }
                              }}
                              data-error-key={`item-${index}-lot-${lotIdx}-lotNumber`}
                              className={cn(
                                "mt-1 w-full rounded-lg border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all",
                                isHighlighted && "border-primary ring-2 ring-primary/20",
                                errors[`item-${index}-lot-${lotIdx}-lotNumber`] 
                                  ? "border-error focus:ring-error/40" 
                                  : "border-border"
                              )}
                              aria-invalid={!!errors[`item-${index}-lot-${lotIdx}-lotNumber`]}
                              placeholder="LOT-123"
                              disabled={isSubmitting}
                            />
                            {errors[`item-${index}-lot-${lotIdx}-lotNumber`] && (
                              <p className="text-xs text-error mt-1">
                                {errors[`item-${index}-lot-${lotIdx}-lotNumber`]}
                              </p>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-medium text-muted-foreground">Expiry Date</label>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs"
                                onClick={() => setBarcodeScannerState({ itemIndex: index, lotIndex: lotIdx, field: "expiryDate" })}
                                disabled={isSubmitting}
                                title="Scan barcode for expiry date"
                              >
                                <Camera className="h-3 w-3" />
                              </Button>
                            </div>
                            <input
                              type="date"
                              value={lot.expiryDate}
                              onChange={(e) =>
                                handleLotFieldChange(index, lotIdx, "expiryDate", e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                              disabled={isSubmitting}
                            />
                          </div>

                          <div>
                            <label className="text-xs font-medium text-muted-foreground">Quantity</label>
                            <input
                              type="number"
                              min="0"
                              value={lot.quantity}
                              onChange={(e) =>
                                handleLotFieldChange(
                                  index,
                                  lotIdx,
                                  "quantity",
                                  parseInt(e.target.value, 10) || 0
                                )
                              }
                              data-error-key={`item-${index}-lot-${lotIdx}-quantity`}
                              className={cn(
                                "mt-1 w-full rounded-lg border border-border bg-background px-2 py-1 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary",
                                errors[`item-${index}-lot-${lotIdx}-quantity`] && "border-error focus:ring-error/40"
                              )}
                              aria-invalid={!!errors[`item-${index}-lot-${lotIdx}-quantity`]}
                              disabled={isSubmitting}
                            />
                            {errors[`item-${index}-lot-${lotIdx}-quantity`] && (
                              <p className="text-xs text-error mt-1">
                                {errors[`item-${index}-lot-${lotIdx}-quantity`]}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="text-xs font-medium text-muted-foreground">
                              Manufacturer Lot
                            </label>
                            <input
                              type="text"
                              value={lot.manufacturerLotNumber}
                              onChange={(e) =>
                                handleLotFieldChange(
                                  index,
                                  lotIdx,
                                  "manufacturerLotNumber",
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="Optional"
                              disabled={isSubmitting}
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-medium text-muted-foreground">
                                Serial Numbers
                              </label>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs"
                                onClick={() => setBarcodeScannerState({ itemIndex: index, lotIndex: lotIdx, field: "serialNumbers" })}
                                disabled={isSubmitting}
                                title="Scan barcode for serial number"
                              >
                                <Camera className="h-3 w-3" />
                              </Button>
                            </div>
                            <input
                              type="text"
                              value={lot.serialNumbersInput}
                              onChange={(e) =>
                                handleLotFieldChange(
                                  index,
                                  lotIdx,
                                  "serialNumbersInput",
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="Comma-separated"
                              disabled={isSubmitting}
                            />
                          </div>
                        </div>
                        
                        {/* Remaining quantity helper */}
                        {lotIdx === item.lots.length - 1 && remaining > 0 && (
                          <div className="text-xs text-muted-foreground bg-muted/50 rounded p-2 border border-border/50">
                            <Info className="h-3 w-3 inline mr-1" />
                            {remaining} unit{remaining !== 1 ? 's' : ''} remaining to allocate
                          </div>
                        )}
                      </div>
                    );
                    })}
                  </div>

                  {lotAllocationStatus[index] && !lotAllocationStatus[index].isQuantityMatch && (
                    <p className="text-xs text-amber-600 font-medium">
                      Allocate the remaining{" "}
                      {Math.abs(
                        lotAllocationStatus[index].totalRequired - lotAllocationStatus[index].totalAllocated
                      )}{" "}
                      units across the lots for {item.productName}.
                    </p>
                  )}

                  {errors[`item-${index}-lots`] && (
                    <p className="text-xs text-error">{errors[`item-${index}-lots`]}</p>
                  )}
                </div>
              ))}
            </div>
            {errors.items && <p className="text-xs text-error mt-2">{errors.items}</p>}
          </FormSection>
        )}

        {/* Notes */}
        <FormSection title="Additional Information">
          <FormField label="Notes (For Internal Use)" htmlFor="notes">
            <textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              disabled={isSubmitting}
              placeholder="Add any internal notes about this receive..."
            />
          </FormField>
        </FormSection>

        {/* Barcode Scanner Modal */}
        {barcodeScannerState && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
            <div className="relative w-full max-w-md mx-4">
              <BarcodeScanner
                onScan={handleBarcodeScanForLot}
                onError={(error) => {
                  console.error("Barcode scan error:", error);
                }}
                className="w-full"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setBarcodeScannerState(null)}
                className="absolute top-4 right-4"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* File Attachments (Placeholder) */}
        <FormSection title="Attach File(s) to Purchase Receive">
          <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
            <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground mb-2">
              Drag or Drop your Receipts
            </p>
            <p className="text-xs text-muted-foreground mb-4">
              Maximum file size allowed is 10MB
            </p>
            <Button type="button" variant="outline" disabled>
              <Upload className="h-4 w-4 mr-2" />
              Upload File
            </Button>
            <p className="text-xs text-muted-foreground mt-2">
              You can upload a maximum of 5 files, 10MB each
            </p>
          </div>
        </FormSection>

        {/* Error Message */}
        {errors.submit && (
          <div className="bg-error/10 border border-error rounded-lg p-4">
            <p className="text-sm text-error">{errors.submit}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-border">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (!confirmIfUnsaved()) return;
              if (onCancel) {
                onCancel();
              } else if (returnTo) {
                router.push(returnTo);
              } else {
                router.push("/purchases/receives");
              }
            }}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <div className="flex gap-3">
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || isLoading}
              className="inline-flex items-center gap-2"
            >
              {isSubmitting ? "Saving..." : "Save as Received"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  </div>
  );
}

