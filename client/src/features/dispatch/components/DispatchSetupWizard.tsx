/**
 * Dispatch Setup Wizard
 * Multi-step wizard for configuring dispatch module
 */

"use client";

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { Package, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Step1Dispatch from "./setup-steps/Step1Dispatch";

const STEPS = [
  {
    id: "dispatch",
    title: "Create a dispatch",
    description: "Track order fulfillment and delivery",
    component: Step1Dispatch,
  },
];

export default function DispatchSetupWizard() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

  const step = STEPS[currentStep];
  const StepComponent = step.component;
  const isLastStep = currentStep === STEPS.length - 1;
  const allStepsCompleted = completedSteps.size === STEPS.length;

  const handleStepComplete = (data?: any) => {
    const stepId = step.id;
    setCompletedSteps((prev) => new Set([...prev, stepId]));

    if (isLastStep) {
      handleWizardComplete();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleStepSkip = () => {
    if (isLastStep) {
      handleWizardComplete();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleWizardComplete = () => {
    // Mark dispatch as complete in onboarding
    if (typeof window !== "undefined") {
      const progress = JSON.parse(localStorage.getItem("inventory-onboarding-progress") || "{}");
      progress.dispatch = true;
      localStorage.setItem("inventory-onboarding-progress", JSON.stringify(progress));
    }
    router.push("/");
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    } else {
      router.push("/");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Package className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-3xl font-bold">Dispatch Setup</h1>
        <p className="mt-2 text-muted-foreground">
          Configure your dispatch module to track order fulfillment and delivery
        </p>
      </div>

      {/* Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Step {currentStep + 1} of {STEPS.length}</span>
          <span className="text-muted-foreground">
            {completedSteps.size} of {STEPS.length} completed
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Steps List */}
      <div className="space-y-2">
        {STEPS.map((s, index) => (
          <div
            key={s.id}
            className={`
              flex items-center gap-3 rounded-lg border p-4
              ${index === currentStep ? "border-primary bg-primary/5" : "border-border bg-card"}
              ${index < currentStep ? "opacity-75" : ""}
            `}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
              {completedSteps.has(s.id) ? (
                <CheckCircle2 className="h-5 w-5 text-success" />
              ) : (
                <span className="text-sm font-medium">{index + 1}</span>
              )}
            </div>
            <div className="flex-1">
              <div className="font-medium">{s.title}</div>
              <div className="text-sm text-muted-foreground">{s.description}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Current Step Content */}
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="mb-4">
          <h2 className="text-xl font-semibold">{step.title}</h2>
          <p className="text-sm text-muted-foreground">{step.description}</p>
        </div>
        <Suspense fallback={<div className="py-8 text-center text-sm text-muted-foreground">Loading step...</div>}>
          <StepComponent onComplete={handleStepComplete} onSkip={handleStepSkip} />
        </Suspense>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between border-t pt-6">
        <Button variant="outline" onClick={handleBack}>
          {currentStep === 0 ? "Back to Dashboard" : "Previous"}
        </Button>
        {allStepsCompleted && (
          <Button onClick={handleWizardComplete}>
            Complete Setup
          </Button>
        )}
      </div>
    </div>
  );
}


