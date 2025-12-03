/**
 * LifecycleFlowchart Component
 * Visual representation of business process flows
 * Separation of concerns: Pure UI component, no business logic
 */

"use client";

import { useMemo, isValidElement, cloneElement } from "react";
import { ArrowRight, ArrowDown, CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LifecycleFlowchartProps, LifecycleStep, LifecycleConnection } from "./types";
import type { ComponentType, ReactNode, ReactElement } from "react";

const renderStepIcon = (
  icon?: ReactNode | ComponentType<{ className?: string }>,
  className?: string
) => {
  if (!icon) return null;

  if (isValidElement(icon)) {
    const element = icon as ReactElement<{ className?: string }>;
    return cloneElement(element, {
      className: cn(element.props.className, className),
    });
  }

  if (
    typeof icon === "function" ||
    (typeof icon === "object" &&
      icon !== null &&
      "render" in icon &&
      typeof (icon as any).render === "function")
  ) {
    const IconComponent = icon as ComponentType<{ className?: string }>;
    return <IconComponent className={className} />;
  }

  return icon;
};

/**
 * LifecycleFlowchart component
 * Displays a visual flowchart of process steps
 */
export default function LifecycleFlowchart({
  steps,
  connections,
  currentStep,
  orientation = "horizontal",
  className,
  title,
}: LifecycleFlowchartProps) {
  // Validate steps and connections
  const validSteps = useMemo(() => {
    const stepIds = new Set(steps.map((s) => s.id));
    return connections.filter(
      (conn) => stepIds.has(conn.from) && stepIds.has(conn.to)
    );
  }, [steps, connections]);

  const isHorizontal = orientation === "horizontal";

  const getStepById = (id: string): LifecycleStep | undefined => {
    return steps.find((step) => step.id === id);
  };

  const isStepActive = (stepId: string): boolean => {
    return currentStep === stepId;
  };

  const isStepCompleted = (stepId: string): boolean => {
    if (!currentStep) return false;
    const currentIndex = steps.findIndex((s) => s.id === currentStep);
    const stepIndex = steps.findIndex((s) => s.id === stepId);
    return stepIndex < currentIndex;
  };

  return (
    <div className={cn("w-full", className)}>
      {title && (
        <h4 className="mb-4 text-center text-sm font-medium text-foreground">
          {title}
        </h4>
      )}
      <div
        className={cn(
          "flex items-center justify-center p-6",
          isHorizontal ? "flex-row flex-wrap" : "flex-col"
        )}
      >
      {steps.map((step, index) => {
        const isActive = isStepActive(step.id);
        const isCompleted = isStepCompleted(step.id);
        const stepColor = step.color || (isActive ? "primary" : "muted");

        // Find connections from this step
        const outgoingConnections = validSteps.filter(
          (conn) => conn.from === step.id
        );

        return (
          <div
            key={step.id}
            className={cn(
              "flex items-center",
              isHorizontal ? "flex-row" : "flex-col"
            )}
          >
            {/* Step */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "flex flex-col items-center justify-center rounded-lg border-2 p-4 transition-all",
                  "min-w-[120px]",
                  isActive
                    ? "border-primary bg-primary/10 shadow-lg scale-105"
                    : isCompleted
                    ? "border-success bg-success/10"
                    : "border-border bg-card",
                  stepColor === "primary" && "border-primary",
                  stepColor === "success" && "border-success",
                  stepColor === "warning" && "border-warning",
                  stepColor === "error" && "border-error"
                )}
              >
                {/* Icon */}
                {step.icon ? (
                  <div
                    className={cn(
                      "mb-2",
                      isActive ? "text-primary" : isCompleted ? "text-success" : "text-muted-foreground"
                    )}
                  >
                    {renderStepIcon(step.icon, "h-6 w-6")}
                  </div>
                ) : (
                  <div className="mb-2">
                    {isCompleted ? (
                      <CheckCircle2 className="h-6 w-6 text-success" />
                    ) : (
                      <Circle className={cn(
                        "h-6 w-6",
                        isActive ? "text-primary" : "text-muted-foreground"
                      )} />
                    )}
                  </div>
                )}

                {/* Label */}
                <span
                  className={cn(
                    "text-sm font-medium text-center",
                    isActive
                      ? "text-primary"
                      : isCompleted
                      ? "text-success"
                      : "text-foreground"
                  )}
                >
                  {step.label}
                </span>

                {/* Description */}
                {step.description && (
                  <span className="mt-1 text-xs text-center text-muted-foreground">
                    {step.description}
                  </span>
                )}
              </div>
            </div>

            {/* Connection Arrow */}
            {index < steps.length - 1 && (
              <div
                className={cn(
                  "flex items-center justify-center",
                  isHorizontal ? "mx-2" : "my-2"
                )}
              >
                {isHorizontal ? (
                  <ArrowRight className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ArrowDown className="h-5 w-5 text-muted-foreground" />
                )}
                {/* Connection label */}
                {outgoingConnections.length > 0 &&
                  outgoingConnections[0].label && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      {outgoingConnections[0].label}
                    </span>
                  )}
              </div>
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
}

