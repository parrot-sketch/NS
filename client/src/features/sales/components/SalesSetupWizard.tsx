/**
 * Sales Setup Wizard Component
 * Multi-step wizard to configure sales module
 * Similar structure to Purchase Setup Wizard
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/hooks/useOnboarding";
import { useQuery } from "@tanstack/react-query";
import { customerService } from "@/services/customerService";
import { salesOrderService } from "@/services/salesOrderService";
import { invoiceService } from "@/services/invoiceService";
import {
  CheckCircle2,
  Circle,
  ShoppingCart,
  Users,
  ClipboardList,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Step1Customers from "./setup-steps/Step1Customers";
import Step2SalesOrders from "./setup-steps/Step2SalesOrders";
import Step3Invoices from "./setup-steps/Step3Invoices";

export type SalesSetupStep = "customers" | "orders" | "invoices";

interface SalesSetupWizardProps {
  onComplete?: () => void;
}

const STEPS: Array<{
  id: SalesSetupStep;
  title: string;
  description: string;
  icon: typeof Users;
}> = [
  {
    id: "customers",
    title: "Add Customers",
    description: "Create your customer contacts",
    icon: Users,
  },
  {
    id: "orders",
    title: "Sales Orders",
    description: "Create sales orders",
    icon: ClipboardList,
  },
  {
    id: "invoices",
    title: "Invoices",
    description: "Create customer invoices",
    icon: FileText,
  },
];

export default function SalesSetupWizard({ onComplete }: SalesSetupWizardProps) {
  const router = useRouter();
  const { progress, markStepComplete } = useOnboarding();
  const [currentStep, setCurrentStep] = useState<SalesSetupStep>("customers");
  const [stepData, setStepData] = useState<Record<SalesSetupStep, any>>({
    customers: {},
    orders: {},
    invoices: {},
  });
  const [isMounted, setIsMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Check if customers, sales orders, and invoices exist (auto-detect completion)
  const { data: customersResponse } = useQuery({
    queryKey: ["customers", "setup-check"],
    queryFn: () => customerService.getCustomers({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: salesOrdersResponse } = useQuery({
    queryKey: ["sales-orders", "setup-check"],
    queryFn: () => salesOrderService.getSalesOrders({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: invoicesResponse } = useQuery({
    queryKey: ["invoices", "setup-check"],
    queryFn: () => invoiceService.getInvoices({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  const hasCustomers = (customersResponse?.items?.length || 0) > 0;
  const hasSalesOrders = (salesOrdersResponse?.items?.length || 0) > 0;
  const hasInvoices = (invoicesResponse?.items?.length || 0) > 0;

  // Track individual step completion
  const stepCompletion = {
    customers: hasCustomers,
    orders: hasSalesOrders,
    invoices: hasInvoices,
  };

  // Get completed steps (only after mount to prevent hydration issues)
  const completedSteps = isMounted
    ? new Set<SalesSetupStep>(
        Object.entries(stepCompletion)
          .filter(([_, completed]) => completed)
          .map(([step]) => step as SalesSetupStep)
      )
    : new Set<SalesSetupStep>();

  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);
  // Use 0% progress on server, actual progress on client after mount
  const progressPercentage = isMounted
    ? ((completedSteps.size + (completedSteps.has(currentStep) ? 0 : 0.5)) / STEPS.length) * 100
    : 0;

  // Auto-mark sales complete if all steps are done
  useEffect(() => {
    if (isMounted && hasCustomers && hasSalesOrders && hasInvoices && !progress.sales) {
      markStepComplete("sales");
    }
  }, [isMounted, hasCustomers, hasSalesOrders, hasInvoices, progress.sales, markStepComplete]);

  const handleStepComplete = (step: SalesSetupStep, data?: any) => {
    if (data) {
      setStepData((prev) => ({ ...prev, [step]: data }));
    }
    // Progress is auto-detected, but we can still mark manually if needed
    if (hasCustomers && hasSalesOrders && hasInvoices) {
      markStepComplete("sales");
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
    markStepComplete("sales");
    onComplete?.();
    router.push("/");
  };

  const handleSkip = () => {
    handleNext();
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case "customers":
        return (
          <Step1Customers
            onComplete={(data) => {
              handleStepComplete("customers", data);
              handleNext();
            }}
            onSkip={handleSkip}
          />
        );
      case "orders":
        return (
          <Step2SalesOrders
            onComplete={(data) => {
              handleStepComplete("orders", data);
              handleNext();
            }}
            onSkip={handleSkip}
          />
        );
      case "invoices":
        return (
          <Step3Invoices
            onComplete={(data) => {
              handleStepComplete("invoices", data);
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
          Configure the Sales module
        </h1>
        <p className="text-muted-foreground">
          Prepare to sell items by adding customers in your inventory system. You can also create a sales order and send an invoice to your customers when they purchase items.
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
            {renderStepContent()}
          </div>
        </div>
      </div>
    </div>
  );
}



