/**
 * EmptyState Usage Examples
 * Demonstrates proper usage with different scenarios
 * 
 * Shows how to use EmptyState with lifecycle diagrams, features, and actions
 */

"use client";

import { useRouter } from "next/navigation";
import {
  Box,
  Plus,
  Upload,
  FileText,
  ShoppingBag,
  CheckCircle2,
  DollarSign,
  Package,
  SlidersHorizontal,
} from "lucide-react";
import { EmptyState } from "@/components/data-display";
import type {
  EmptyStateProps,
  LifecycleFlowchartProps,
} from "@/components/data-display/types";

/**
 * Example 1: Simple Empty State (Items Module)
 * Basic empty state with primary action
 */
export function ItemsEmptyStateExample() {
  const router = useRouter();

  return (
    <EmptyState
      icon={<Box className="h-16 w-16 text-muted-foreground" />}
      title="Create standalone items and services that you buy and sell"
      description="Add products to your inventory catalog to start managing your stock."
      primaryAction={{
        label: "New Item",
        onClick: () => router.push("/items/new"),
        icon: <Plus className="h-4 w-4" />,
        permission: "products.create",
      }}
      secondaryAction={{
        label: "Import Items",
        onClick: () => console.log("Import items"),
        icon: <Upload className="h-4 w-4" />,
        variant: "outline",
      }}
    />
  );
}

/**
 * Example 2: Empty State with Lifecycle Diagram (Sales Orders)
 * Shows process flow visualization
 */
export function SalesOrderEmptyStateExample() {
  const router = useRouter();

  const lifecycleDiagram: LifecycleFlowchartProps = {
    title: "Life cycle of a Sales Order",
    steps: [
      {
        id: "customer-request",
        label: "CUSTOMER REQUEST",
        icon: <ShoppingBag className="h-6 w-6" />,
      },
      {
        id: "accepted-estimate",
        label: "ACCEPTED ESTIMATE",
        icon: <CheckCircle2 className="h-6 w-6" />,
      },
      {
        id: "create-order",
        label: "CREATE SALES ORDER",
        icon: <FileText className="h-6 w-6" />,
      },
      {
        id: "confirm-order",
        label: "CONFIRM SALES ORDER",
        icon: <CheckCircle2 className="h-6 w-6" />,
      },
      {
        id: "convert-invoice",
        label: "CONVERT TO INVOICE",
        icon: <FileText className="h-6 w-6" />,
      },
      {
        id: "get-paid",
        label: "GET PAID",
        icon: <DollarSign className="h-6 w-6" />,
      },
    ],
    connections: [
      { from: "customer-request", to: "accepted-estimate", type: "dashed" },
      { from: "accepted-estimate", to: "create-order", type: "dashed" },
      { from: "create-order", to: "confirm-order", type: "solid", label: "CONVERT TO OPEN" },
      { from: "confirm-order", to: "convert-invoice", type: "dashed" },
      { from: "convert-invoice", to: "get-paid", type: "dashed" },
    ],
    orientation: "horizontal",
  };

  const features = [
    {
      label: "Create and send a sales order to your customers when you are in need of a product.",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: "Convert the sales order into an invoice after you receive an invoice for your purchase.",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: "Set conditions that determine when a sales order is marked as closed.",
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
  ];

  return (
    <EmptyState
      icon={<ShoppingBag className="h-16 w-16 text-muted-foreground" />}
      title="Start Managing Your Sales Activities!"
      description="Create, customize and send professional Sales Orders."
      primaryAction={{
        label: "CREATE SALES ORDER",
        onClick: () => router.push("/sales/orders/new"),
        icon: <Plus className="h-4 w-4" />,
        permission: "orders.create",
      }}
      lifecycleDiagram={lifecycleDiagram}
      features={features}
    />
  );
}

/**
 * Example 3: Empty State with Active Lifecycle (Inventory Adjustments)
 * Shows current step in process
 */
export function InventoryAdjustmentEmptyStateExample() {
  const router = useRouter();

  const lifecycleDiagram: LifecycleFlowchartProps = {
    title: "Keep Your Inventory Accurate",
    steps: [
      {
        id: "identify-discrepancy",
        label: "Identify Discrepancy",
        icon: <Package className="h-6 w-6" />,
      },
      {
        id: "create-adjustment",
        label: "Create Adjustment",
        icon: <SlidersHorizontal className="h-6 w-6" />,
      },
      {
        id: "review-approve",
        label: "Review & Approve",
        icon: <CheckCircle2 className="h-6 w-6" />,
      },
      {
        id: "update-stock",
        label: "Update Stock",
        icon: <Package className="h-6 w-6" />,
      },
    ],
    connections: [
      { from: "identify-discrepancy", to: "create-adjustment" },
      { from: "create-adjustment", to: "review-approve" },
      { from: "review-approve", to: "update-stock" },
    ],
    currentStep: "create-adjustment", // Shows current step
    orientation: "horizontal",
  };

  return (
    <EmptyState
      icon={<SlidersHorizontal className="h-16 w-16 text-muted-foreground" />}
      title="Keep Your Inventory Accurate"
      description="Adjust your inventory to ensure accurate quantity and value."
      primaryAction={{
        label: "CREATE ADJUSTMENT",
        onClick: () => router.push("/inventory/adjustments/new"),
        icon: <Plus className="h-4 w-4" />,
        permission: "inventory.create",
      }}
      lifecycleDiagram={lifecycleDiagram}
      helpText="Click here to import adjustments from file"
    />
  );
}

/**
 * Example 4: Compact Empty State (Simple List)
 * Smaller version for compact spaces
 */
export function CompactEmptyStateExample() {
  return (
    <EmptyState
      icon={<Box className="h-12 w-12 text-muted-foreground" />}
      title="No items found"
      description="Try adjusting your search or filters."
      size="compact"
      primaryAction={{
        label: "Clear Filters",
        onClick: () => console.log("Clear filters"),
        variant: "outline",
      }}
    />
  );
}

/**
 * Example 5: Large Empty State with Features (Purchase Orders)
 * Full-featured empty state
 */
export function PurchaseOrderEmptyStateExample() {
  const router = useRouter();

  const lifecycleDiagram: LifecycleFlowchartProps = {
    title: "Life cycle of a Purchase Order",
    steps: [
      {
        id: "raise-po",
        label: "RAISE PURCHASE ORDER",
        icon: <FileText className="h-6 w-6" />,
      },
      {
        id: "convert-open",
        label: "CONVERT TO OPEN",
        icon: <CheckCircle2 className="h-6 w-6" />,
      },
      {
        id: "receive-goods",
        label: "RECEIVE GOODS",
        icon: <Package className="h-6 w-6" />,
      },
      {
        id: "convert-bill",
        label: "CONVERT TO BILL",
        icon: <FileText className="h-6 w-6" />,
      },
      {
        id: "record-payment",
        label: "RECORD PAYMENT",
        icon: <DollarSign className="h-6 w-6" />,
      },
    ],
    connections: [
      { from: "raise-po", to: "convert-open", type: "dashed" },
      { from: "convert-open", to: "receive-goods", type: "dashed", label: "RECEIVE GOODS" },
      { from: "receive-goods", to: "convert-bill", type: "dashed", label: "CONVERT TO BILL" },
      { from: "convert-bill", to: "record-payment", type: "dashed", label: "RECORD PAYMENT" },
    ],
    orientation: "horizontal",
  };

  const features = [
    {
      label: "Create and send a purchase order to your vendors when you are in need of a product.",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: "Convert the purchase order into a bill after you receive an invoice for your purchase.",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      label: "Set conditions that determine when a purchase order is marked as closed.",
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
  ];

  return (
    <EmptyState
      icon={<ShoppingBag className="h-24 w-24 text-muted-foreground" />}
      title="Start Managing Your Purchase Activities!"
      description="Create, customize, and send professional Purchase Orders to your vendors."
      primaryAction={{
        label: "CREATE NEW PURCHASE ORDER",
        onClick: () => router.push("/purchases/orders/new"),
        icon: <Plus className="h-4 w-4" />,
        permission: "orders.create",
      }}
      secondaryAction={{
        label: "Import Purchase Orders",
        onClick: () => console.log("Import POs"),
        icon: <Upload className="h-4 w-4" />,
        variant: "outline",
      }}
      lifecycleDiagram={lifecycleDiagram}
      features={features}
      size="large"
    />
  );
}

/**
 * Key Principles Demonstrated:
 * 
 * 1. Separation of Concerns:
 *    - EmptyState is pure UI component
 *    - Business logic (navigation, permissions) handled by parent
 *    - Lifecycle diagram is separate component
 * 
 * 2. Type Safety:
 *    - All props properly typed
 *    - Lifecycle steps and connections type-safe
 *    - Action handlers typed
 * 
 * 3. Security:
 *    - Permission checks on actions
 *    - Safe defaults
 *    - No direct DOM manipulation
 * 
 * 4. User Experience:
 *    - Clear call-to-action buttons
 *    - Visual process flows
 *    - Helpful descriptions
 *    - Multiple size variants
 * 
 * 5. Clean Code:
 *    - Reusable components
 *    - Clear naming
 *    - Proper exports
 *    - Examples for different scenarios
 */

