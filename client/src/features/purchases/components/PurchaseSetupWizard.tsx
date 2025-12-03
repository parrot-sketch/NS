/**
 * Purchase Setup Wizard Component
 * Multi-step wizard to configure purchase module
 * Similar structure to Inventory Setup Wizard
 */

"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/hooks/useOnboarding";
import { useQuery } from "@tanstack/react-query";
import { supplierService } from "@/services/supplierService";
import { orderService } from "@/services/orderService";
import { billService } from "@/services/billService";
import {
  CheckCircle2,
  Circle,
  ShoppingBag,
  Store,
  ClipboardList,
  FileText,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Step1Vendors from "./setup-steps/Step1Vendors";
import Step2PurchaseOrders from "./setup-steps/Step2PurchaseOrders";
import Step3Bills from "./setup-steps/Step3Bills";

export type PurchaseSetupStep = "vendors" | "orders" | "bills";

interface PurchaseSetupWizardProps {
  onComplete?: () => void;
}

const STEPS: Array<{
  id: PurchaseSetupStep;
  title: string;
  description: string;
  icon: typeof Store;
}> = [
  {
    id: "vendors",
    title: "Add Vendors",
    description: "Create your vendor contacts",
    icon: Store,
  },
  {
    id: "orders",
    title: "Purchase Orders",
    description: "Create purchase orders",
    icon: ClipboardList,
  },
  {
    id: "bills",
    title: "Bills",
    description: "Record vendor bills",
    icon: FileText,
  },
];

export default function PurchaseSetupWizard({ onComplete }: PurchaseSetupWizardProps) {
  const router = useRouter();
  const { progress, markStepComplete } = useOnboarding();
  const [currentStep, setCurrentStep] = useState<PurchaseSetupStep>("vendors");
  const [stepData, setStepData] = useState<Record<PurchaseSetupStep, any>>({
    vendors: {},
    orders: {},
    bills: {},
  });
  const [isMounted, setIsMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Check if vendors, orders, and bills exist (auto-detect completion)
  const { data: suppliersResponse } = useQuery({
    queryKey: ["suppliers", "setup-check"],
    queryFn: () => supplierService.getSuppliers({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: ordersResponse } = useQuery({
    queryKey: ["orders", "setup-check"],
    queryFn: () => orderService.getOrders({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: billsResponse } = useQuery({
    queryKey: ["bills", "setup-check"],
    queryFn: () => billService.getBills({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  const hasVendors = useMemo(() => {
    if (!suppliersResponse) return false;
    return suppliersResponse.items?.length > 0 || false;
  }, [suppliersResponse]);
  const hasOrders = useMemo(() => {
    if (!ordersResponse) return false;
    if ("items" in ordersResponse && Array.isArray(ordersResponse.items)) {
      return ordersResponse.items.length > 0;
    }
    return false;
  }, [ordersResponse]);
  
  const hasBills = useMemo(() => {
    if (!billsResponse) return false;
    if ("bills" in billsResponse && Array.isArray(billsResponse.bills)) {
      return billsResponse.bills.length > 0;
    }
    return false;
  }, [billsResponse]);

  // Track individual step completion
  const stepCompletion = {
    vendors: hasVendors,
    orders: hasOrders,
    bills: hasBills,
  };

  // Get completed steps (only after mount to prevent hydration issues)
  const completedSteps = isMounted
    ? new Set<PurchaseSetupStep>(
        Object.entries(stepCompletion)
          .filter(([_, completed]) => completed)
          .map(([step]) => step as PurchaseSetupStep)
      )
    : new Set<PurchaseSetupStep>();

  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);
  // Use 0% progress on server, actual progress on client after mount
  const progressPercentage = isMounted
    ? ((completedSteps.size + (completedSteps.has(currentStep) ? 0 : 0.5)) / STEPS.length) * 100
    : 0;

  // Auto-mark purchases complete if all steps are done
  useEffect(() => {
    if (isMounted && hasVendors && hasOrders && hasBills && !progress.purchases) {
      markStepComplete("purchases");
    }
  }, [isMounted, hasVendors, hasOrders, hasBills, progress.purchases, markStepComplete]);

  const handleStepComplete = (step: PurchaseSetupStep, data?: any) => {
    if (data) {
      setStepData((prev) => ({ ...prev, [step]: data }));
    }
    // Progress is auto-detected, but we can still mark manually if needed
    if (hasVendors && hasOrders && hasBills) {
      markStepComplete("purchases");
    }
  };

  const handleNext = () => {
    if (currentStepIndex < STEPS.length - 1) {
      setCurrentStep(STEPS[currentStepIndex + 1].id);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStep(STEPS[currentStepIndex - 1].id);
    }
  };

  const handleComplete = () => {
    markStepComplete("purchases");
    onComplete?.();
    router.push("/");
  };

  const handleSkip = () => {
    handleNext();
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case "vendors":
        return (
          <Step1Vendors
            onComplete={(data) => {
              handleStepComplete("vendors", data);
              handleNext();
            }}
            onSkip={handleSkip}
          />
        );
      case "orders":
        return (
          <Step2PurchaseOrders
            onComplete={(data) => {
              handleStepComplete("orders", data);
              handleNext();
            }}
            onSkip={handleSkip}
          />
        );
      case "bills":
        return (
          <Step3Bills
            onComplete={(data) => {
              handleStepComplete("bills", data);
              handleComplete();
            }}
            onSkip={handleComplete}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto px-6 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold text-foreground mb-2">
          Configure the Purchases module
        </h1>
        <p className="text-muted-foreground">
          Get ready to record purchase details by adding your vendors. You can also create a purchase order and bill for any items you buy from your vendors.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-foreground">
            {Math.round(progressPercentage)}% Completed
          </span>
          <span className="text-sm text-muted-foreground">
            Step {currentStepIndex + 1} of {STEPS.length}
          </span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-linear-to-r from-primary via-accent to-success transition-all duration-500 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar - Steps Navigation */}
        <div className="lg:col-span-1">
            <div className="space-y-2">
            {STEPS.map((step, index) => {
              // Only show completed state after mount to prevent hydration mismatch
              const isCompleted = isMounted && completedSteps.has(step.id);
              const isActive = currentStep === step.id;
              const StepIcon = step.icon;

              return (
                <div
                  key={step.id}
                  className={cn(
                    "flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-colors",
                    isActive
                      ? "bg-primary/10 border-l-4 border-primary"
                      : "hover:bg-muted/50",
                    isCompleted && "opacity-75"
                  )}
                  onClick={() => setCurrentStep(step.id)}
                >
                  <div className="mt-0.5">
                    {isCompleted ? (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <StepIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                      <h3
                        className={cn(
                          "font-medium text-sm",
                          isActive && "text-primary"
                        )}
                      >
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <div className="bg-card rounded-lg border border-border p-6">
            <Suspense fallback={<div className="py-8 text-center text-sm text-muted-foreground">Loading step...</div>}>
              {renderStepContent()}
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}

