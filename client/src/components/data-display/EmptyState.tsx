/**
 * EmptyState Component
 * Reusable empty state component with lifecycle diagrams
 * Separation of concerns: Pure UI component, receives all data via props
 */

"use client";

import { useMemo, isValidElement, cloneElement } from "react";
import { CheckCircle2, Circle, FileText, Upload } from "lucide-react";
import { useAuth } from "@/hooks";
import { cn } from "@/lib/utils";
import Button from "@/components/ui/Button";
import LifecycleFlowchart from "./LifecycleFlowchart";
import type { EmptyStateProps } from "./types";
import type { ComponentType, ReactNode, ReactElement } from "react";

const renderIcon = (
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
 * EmptyState component
 * Displays helpful empty state with actions and optional lifecycle diagram
 */
export default function EmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  lifecycleDiagram,
  features,
  helpText,
  className,
  size = "default",
}: EmptyStateProps) {
  const { checkPermission } = useAuth();

  // Filter actions based on permissions
  const visiblePrimaryAction = useMemo(() => {
    if (!primaryAction) return null;
    if (primaryAction.disabled) return null;
    if (primaryAction.permission && !checkPermission(primaryAction.permission as any)) {
      return null;
    }
    return primaryAction;
  }, [primaryAction, checkPermission]);

  const visibleSecondaryAction = useMemo(() => {
    if (!secondaryAction) return null;
    if (secondaryAction.disabled) return null;
    if (secondaryAction.permission && !checkPermission(secondaryAction.permission as any)) {
      return null;
    }
    return secondaryAction;
  }, [secondaryAction, checkPermission]);

  const sizeClasses = {
    default: "py-12 px-6",
    compact: "py-8 px-4",
    large: "py-16 px-8",
  };

  const iconSizeClasses = {
    default: "h-16 w-16",
    compact: "h-12 w-12",
    large: "h-24 w-24",
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        sizeClasses[size],
        className
      )}
    >
      {/* Icon */}
      {icon && (
        <div
          className={cn(
            "mb-6 text-muted-foreground",
            iconSizeClasses[size]
          )}
        >
          {renderIcon(icon, cn("h-full w-full", iconSizeClasses[size]))}
        </div>
      )}

      {/* Title */}
      <h2 className="mb-2 text-2xl font-semibold text-foreground">{title}</h2>

      {/* Description */}
      {description && (
        <p className="mb-6 max-w-md text-muted-foreground">{description}</p>
      )}

      {/* Actions */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        {visiblePrimaryAction && (
          <Button
            variant={visiblePrimaryAction.variant || "primary"}
            onClick={visiblePrimaryAction.onClick}
            disabled={visiblePrimaryAction.disabled}
            size={size === "large" ? "lg" : "md"}
          >
            {visiblePrimaryAction.icon && (
              <span className="mr-2 flex items-center">
                {renderIcon(visiblePrimaryAction.icon, "h-4 w-4")}
              </span>
            )}
            {visiblePrimaryAction.label}
          </Button>
        )}

        {visibleSecondaryAction && (
          <Button
            variant={visibleSecondaryAction.variant || "outline"}
            onClick={visibleSecondaryAction.onClick}
            disabled={visibleSecondaryAction.disabled}
            size={size === "large" ? "lg" : "md"}
          >
            {visibleSecondaryAction.icon && (
              <span className="mr-2 flex items-center">
                {renderIcon(visibleSecondaryAction.icon, "h-4 w-4")}
              </span>
            )}
            {visibleSecondaryAction.label}
          </Button>
        )}
      </div>

      {/* Lifecycle Diagram */}
      {lifecycleDiagram && (
        <div className="mb-8 w-full max-w-4xl">
          <LifecycleFlowchart {...lifecycleDiagram} />
        </div>
      )}

      {/* Features List */}
      {features && features.length > 0 && (
        <div className="mb-6 w-full max-w-md">
          <h3 className="mb-4 text-sm font-medium text-foreground">
            In this module, you can:
          </h3>
          <ul className="space-y-2 text-left">
            {features.map((feature, index) => (
              <li
                key={index}
                className="flex items-start gap-2 text-sm text-muted-foreground"
              >
                {feature.completed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                {feature.icon && (
                  <span className="mt-0.5 shrink-0">
                    {renderIcon(feature.icon, "h-4 w-4")}
                  </span>
                )}
                <span>{feature.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Help Text */}
      {helpText && (
        <div className="mt-4 text-sm text-muted-foreground">
          {typeof helpText === "string" ? (
            <p>{helpText}</p>
          ) : (
            helpText
          )}
        </div>
      )}
    </div>
  );
}

