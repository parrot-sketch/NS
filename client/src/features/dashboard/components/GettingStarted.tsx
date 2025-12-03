/**
 * Getting Started Component
 * Onboarding flow for new users, inspired by Zoho Inventory
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/hooks/useOnboarding";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Button from "@/components/ui/Button";
import {
  CheckCircle2,
  Circle,
  Package,
  ShoppingCart,
  ShoppingBag,
  Truck,
  Play,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import LocationsOnboardingStep from "@/features/locations/components/LocationsOnboardingStep";
import InventoryReferenceOnboardingStep from "@/features/inventory/components/InventoryReferenceOnboardingStep";
import InventoryProductsOnboardingStep from "@/features/inventory/components/InventoryProductsOnboardingStep";
import InventoryStockOnboardingStep from "@/features/inventory/components/InventoryStockOnboardingStep";
import PurchasesOnboardingStep from "@/features/purchases/components/PurchasesOnboardingStep";
import SalesOnboardingStep from "@/features/sales/components/SalesOnboardingStep";

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  actionPath: string;
  secondaryActions?: Array<{
    label: string;
    path: string;
  }>;
  completed: boolean;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "locations",
    title: "Configure Locations",
    description:
      "Set up your locations first: warehouses, pharmacies, clinics, and other storage facilities. Configure location settings, templates, and groups. This is essential since all inventory operations are location-aware.",
    actionLabel: "Create Location",
    actionPath: "/inventory/locations/new",
    secondaryActions: [
      { label: "View Locations", path: "/inventory/locations" },
      { label: "Location Templates", path: "/inventory/locations/templates" },
    ],
    completed: false,
  },
  {
    id: "inventory",
    title: "Configure your Inventory",
    description:
      "Set up your inventory foundation: create categories, units of measure, brands, and manufacturers. Then add your products and set initial stock levels. This ensures your inventory is properly organized and ready to track.",
    actionLabel: "Start Setup Wizard",
    actionPath: "/inventory/setup",
    secondaryActions: [
      { label: "Quick Add Item", path: "/items/new" },
      { label: "View Items", path: "/items" },
    ],
    completed: false,
  },
  {
    id: "purchases",
    title: "Configure the Purchases module",
    description:
      "Get ready to record purchase details by adding your vendors. You can also create a purchase order and bill for any items you buy from your vendors.",
    actionLabel: "Create a vendor",
    actionPath: "/purchases/setup",
    secondaryActions: [
      { label: "Create a Purchase Order", path: "/purchases/orders/new" },
      { label: "Create a bill", path: "/purchases/bills/new" },
    ],
    completed: false,
  },
  {
    id: "sales",
    title: "Configure the Sales module",
    description:
      "Set up your customers and sales workflows. Configure sales orders, invoicing, and customer management.",
    actionLabel: "Configure Sales",
    actionPath: "/sales/setup",
    completed: false,
  },
  {
    id: "dispatch",
    title: "Configure Dispatch",
    description:
      "Learn how to process and dispatch orders. Set up shipping, delivery tracking, and fulfillment workflows.",
    actionLabel: "Configure Dispatch",
    actionPath: "/dispatch/setup",
    secondaryActions: [
      { label: "View Dispatches", path: "/dispatch" },
      { label: "Create a Dispatch", path: "/dispatch/new" },
    ],
    completed: false,
  },
];

export default function GettingStarted() {
  const router = useRouter();
  const { progress, markStepComplete, overallProgress } = useOnboarding();
  const [activeStep, setActiveStep] = useState<string>("locations");
  const NAV_DISABLED = false;

  // Determine which sub-step of inventory onboarding to show
  const inventoryStage: "reference" | "products" | "stock" | "done" =
    !progress.inventory.reference
      ? "reference"
      : !progress.inventory.products
      ? "products"
      : !progress.inventory.stock
      ? "stock"
      : "done";

  // Map onboarding progress to step completion
  // Note: Accounts are auto-configured, so not shown in Getting Started
  const completedSteps = new Set<string>(
    [
      progress.locations ? "locations" : null,
      progress.inventory.reference && progress.inventory.products && progress.inventory.stock && progress.inventory.settings ? "inventory" : null,
      progress.purchases ? "purchases" : null,
      progress.sales ? "sales" : null,
      progress.dispatch ? "dispatch" : null,
    ].filter(Boolean) as string[]
  );

  const handleStepComplete = (stepId: string) => {
    // Persist completion
    if (stepId === "locations") {
      markStepComplete("locations");
    } else if (stepId === "inventory") {
      markStepComplete("inventory", "settings");
    } else {
      markStepComplete(stepId as "purchases" | "sales" | "dispatch");
    }

    // Move to the next step in the flow (if any)
    const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.id === stepId);
    if (currentIndex >= 0 && currentIndex < ONBOARDING_STEPS.length - 1) {
      const nextStep = ONBOARDING_STEPS[currentIndex + 1];
      setActiveStep(nextStep.id);
    }
  };

  const handleAction = (step: OnboardingStep) => {
    router.push(step.actionPath);
  };

  const activeStepData = ONBOARDING_STEPS.find((s) => s.id === activeStep);
  const progressPercentage = overallProgress.percentage;

  return (
    <div className="space-y-8 py-6">
      {/* Welcome Section */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Package className="h-4 w-4" />
            <span>Getting started</span>
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold text-foreground">
              Welcome to BKG-STOCK
            </h1>
            <p className="mt-1 text-sm md:text-base text-muted-foreground max-w-2xl">
              A location-aware medical inventory system. Complete these guided steps to get
              your locations, products, and workflows ready for production use.
            </p>
            <button
              type="button"
              className="mt-2 inline-flex items-center gap-2 text-xs text-primary hover:text-primary/90"
            >
              <Play className="h-3 w-3" />
              Overview of BKG-STOCK
            </button>
          </div>
        </div>
        <div className="flex flex-col items-start gap-3 md:items-end">
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground uppercase tracking-wide">
              Setup progress
            </span>
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {Math.round(progressPercentage)}% complete
            </span>
          </div>
          <div className="w-full md:w-64 h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <Button
            variant="primary"
            onClick={() => {
              router.push("/items/new?mode=quick");
            }}
            className="mt-1 inline-flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Quick create item
          </Button>
        </div>
      </div>

      {/* Getting Started Flow */}
      <div className="rounded-lg border border-border bg-card p-4 sm:p-6 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            Steps to get BKG-STOCK ready for your team
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleStepComplete(activeStep)}
            disabled={completedSteps.has(activeStep)}
          >
            Mark current step as completed
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Steps List */}
          <div className="space-y-3">
            {ONBOARDING_STEPS.map((step) => {
              const isCompleted = completedSteps.has(step.id);
              const isActive = activeStep === step.id;

              let accent =
                "hover:bg-muted/40 border-l-2 border-transparent";
              if (step.id === "locations") {
                accent = isActive
                  ? "border-l-4 border-[#0f4c5c] bg-[#0f4c5c]/10"
                  : "hover:bg-[#0f4c5c]/5";
              } else if (step.id === "inventory") {
                accent = isActive
                  ? "border-l-4 border-[#5f0f40] bg-[#5f0f40]/10"
                  : "hover:bg-[#5f0f40]/5";
              } else if (step.id === "purchases") {
                accent = isActive
                  ? "border-l-4 border-[#e36414] bg-[#e36414]/10"
                  : "hover:bg-[#e36414]/5";
              } else if (step.id === "sales") {
                accent = isActive
                  ? "border-l-4 border-[#fb8b24] bg-[#fb8b24]/10"
                  : "hover:bg-[#fb8b24]/5";
              } else if (step.id === "dispatch") {
                accent = isActive
                  ? "border-l-4 border-[#9a031e] bg-[#9a031e]/10"
                  : "hover:bg-[#9a031e]/5";
              }

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveStep(step.id)}
                  className={cn(
                    "w-full flex items-start gap-3 rounded-lg px-3 py-3 text-left text-sm transition-colors",
                    accent,
                    isCompleted && "opacity-80"
                  )}
                >
                  <div className="mt-0.5">
                    {isCompleted ? (
                      <CheckCircle2 className="h-4 w-4 text-success-600" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {step.id === "inventory" && (
                        <Package className="h-4 w-4 text-muted-foreground" />
                      )}
                      {step.id === "purchases" && (
                        <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                      )}
                      {step.id === "sales" && (
                        <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                      )}
                      {step.id === "dispatch" && (
                        <Truck className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span
                        className={cn(
                          "font-medium",
                          isActive && "text-foreground"
                        )}
                      >
                        {step.title}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {step.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Step Details */}
          {activeStepData && (
            <div className="lg:col-span-2">
              <div className="rounded-lg border border-border bg-background/40 p-5 space-y-4">
                <h3 className="text-lg font-semibold text-foreground">
                  {activeStepData.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {activeStepData.description}
                </p>

                {activeStepData.id === "locations" ? (
                  <LocationsOnboardingStep
                    onCompleted={() => handleStepComplete("locations")}
                  />
                ) : activeStepData.id === "inventory" ? (
                  <>
                    {inventoryStage === "reference" && (
                      <InventoryReferenceOnboardingStep
                        onCompleted={() => {
                          markStepComplete("inventory", "reference");
                        }}
                      />
                    )}
                    {inventoryStage === "products" && (
                      <InventoryProductsOnboardingStep
                        onCompleted={() => {
                          markStepComplete("inventory", "products");
                        }}
                      />
                    )}
                    {inventoryStage === "stock" && (
                      <InventoryStockOnboardingStep
                        onCompleted={() => {
                          markStepComplete("inventory", "stock");
                        }}
                        onGoToItems={() => router.push("/items")}
                      />
                    )}
                    {inventoryStage === "done" && (
                      <div className="rounded-lg border border-border bg-card/70 p-4 text-sm text-muted-foreground">
                        Inventory configuration basics are in place (reference data, products, and
                        initial stock review). You can now fine-tune advanced settings.
                      </div>
                    )}
                  </>
                ) : activeStepData.id === "purchases" ? (
                  <PurchasesOnboardingStep
                    onCompleted={() => handleStepComplete("purchases")}
                  />
                ) : activeStepData.id === "sales" ? (
                  <SalesOnboardingStep
                    onCompleted={() => handleStepComplete("sales")}
                  />
                ) : (
                  <div className="space-y-3">
                    <Button
                      variant="primary"
                      onClick={() => handleAction(activeStepData)}
                      className="w-full sm:w-auto"
                    >
                      {activeStepData.actionLabel}
                    </Button>

                    {activeStepData.secondaryActions && (
                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                        {activeStepData.secondaryActions.map((action, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => router.push(action.path)}
                            className="text-primary hover:underline"
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


