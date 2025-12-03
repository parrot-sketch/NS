/**
 * Inventory Setup Wizard Component
 * Multi-step wizard to configure inventory system
 * Clean, professional design with playful color accents
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useOnboarding } from "@/hooks/useOnboarding";
import {
  CheckCircle2,
  Circle,
  Package,
  Layers,
  Factory,
  Ruler,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Step1ReferenceData from "./setup-steps/Step1ReferenceData";
import Step2Products from "./setup-steps/Step2Products";
import Step3InitialStock from "./setup-steps/Step3InitialStock";
import Step4Settings from "./setup-steps/Step4Settings";

export type SetupStep = "reference" | "products" | "stock" | "settings";

interface SetupWizardProps {
  onComplete?: () => void;
}

const STEPS: Array<{
  id: SetupStep;
  title: string;
  description: string;
  icon: typeof Package;
}> = [
  {
    id: "reference",
    title: "Reference Data",
    description: "Set up categories, units, brands, and manufacturers",
    icon: Layers,
  },
  {
    id: "products",
    title: "Add Products",
    description: "Create your product catalog",
    icon: Package,
  },
  {
    id: "stock",
    title: "Initial Stock",
    description: "Set current inventory levels",
    icon: Factory,
  },
  {
    id: "settings",
    title: "Settings",
    description: "Configure defaults and alerts",
    icon: Ruler,
  },
];

export default function InventorySetupWizard({ onComplete }: SetupWizardProps) {
  const router = useRouter();
  const { progress, markStepComplete } = useOnboarding();
  const [currentStep, setCurrentStep] = useState<SetupStep>("reference");
  const [stepData, setStepData] = useState<Record<SetupStep, any>>({
    reference: {},
    products: {},
    stock: {},
    settings: {},
  });
  const [isMounted, setIsMounted] = useState(false);

  // Prevent hydration mismatch by only using client-side state after mount
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Get completed steps from onboarding progress (only after mount to prevent hydration issues)
  const completedSteps = isMounted
    ? new Set<SetupStep>(
        Object.entries(progress.inventory)
          .filter(([_, completed]) => completed)
          .map(([step]) => step as SetupStep)
      )
    : new Set<SetupStep>();

  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);
  // Use 0% progress on server, actual progress on client after mount
  const progressPercentage = isMounted
    ? ((completedSteps.size + (completedSteps.has(currentStep) ? 0 : 0.5)) / STEPS.length) * 100
    : 0;

  const handleStepComplete = (step: SetupStep, data?: any) => {
    markStepComplete("inventory", step);
    if (data) {
      setStepData((prev) => ({ ...prev, [step]: data }));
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
    // Mark all steps as complete
    markStepComplete("inventory", "settings");
    onComplete?.();
    router.push("/");
  };

  const handleSkip = () => {
    handleNext();
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case "reference":
        return (
          <Step1ReferenceData
            onComplete={(data) => {
              handleStepComplete("reference", data);
              handleNext();
            }}
            onSkip={handleSkip}
          />
        );
      case "products":
        return (
          <Step2Products
            onComplete={(data) => {
              handleStepComplete("products", data);
              handleNext();
            }}
            onSkip={handleSkip}
          />
        );
      case "stock":
        return (
          <Step3InitialStock
            onComplete={(data) => {
              handleStepComplete("stock", data);
              handleNext();
            }}
            onSkip={handleSkip}
            products={stepData.products}
          />
        );
      case "settings":
        return (
          <Step4Settings
            onComplete={(data) => {
              handleStepComplete("settings", data);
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
        <h1 className="text-3xl font-semibold text-foreground mb-2">Configure Your Inventory</h1>
        <p className="text-muted-foreground">
          Set up your inventory system step by step
        </p>

        {/* Progress Bar */}
        <div className="mt-6 h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary via-accent to-success transition-all duration-500 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Steps Sidebar */}
        <div className="lg:col-span-3">
          <div className="sticky top-6">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">
              Setup Steps
            </h2>
            <div className="space-y-1">
              {STEPS.map((step, index) => {
                // Only show completed state after mount to prevent hydration mismatch
                const isCompleted = isMounted && completedSteps.has(step.id);
                const isActive = currentStep === step.id;
                const isPast = currentStepIndex > index;

                return (
                  <button
                    key={step.id}
                    onClick={() => setCurrentStep(step.id)}
                    className={cn(
                      "w-full flex items-start gap-3 p-3 rounded-lg text-left transition-all",
                      "hover:bg-muted/30",
                      isActive && "bg-primary/5 border-l-2 border-primary",
                      isPast && !isActive && "opacity-60"
                    )}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 text-success" />
                      ) : (
                        <Circle
                          className={cn(
                            "h-4 w-4",
                            isActive ? "text-primary" : "text-muted-foreground"
                          )}
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="mb-0.5">
                        <span
                          className={cn(
                            "text-sm font-medium",
                            isActive && "text-primary",
                            isCompleted && "text-success"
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
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-9">
          <div className="space-y-6">
            {/* Step Header */}
            <div className="pb-4 border-b border-border">
              <h2 className="text-2xl font-semibold text-foreground mb-1">
                {STEPS[currentStepIndex].title}
              </h2>
              <p className="text-muted-foreground">
                {STEPS[currentStepIndex].description}
              </p>
            </div>

            {/* Step Content */}
            <div className="min-h-[400px]">
              {renderStepContent()}
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between pt-6 border-t border-border">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentStepIndex === 0}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              <div className="flex items-center gap-2">
                {currentStepIndex < STEPS.length - 1 && (
                  <Button variant="outline" onClick={handleSkip}>
                    Skip
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={handleNext}
                  disabled={currentStepIndex === STEPS.length - 1}
                >
                  {currentStepIndex === STEPS.length - 1 ? (
                    "Complete"
                  ) : (
                    <>
                      Next
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

