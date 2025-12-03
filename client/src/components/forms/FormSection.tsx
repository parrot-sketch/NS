/**
 * FormSection Component
 * Reusable form section wrapper with collapsible functionality
 * Separation of concerns: Pure UI component for form organization
 */

"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  className?: string;
  required?: boolean;
  error?: string;
}

/**
 * FormSection component
 * Organizes form fields into logical sections with optional collapsible behavior
 */
export default function FormSection({
  title,
  description,
  children,
  collapsible = false,
  defaultCollapsed = false,
  className,
  required = false,
  error,
}: FormSectionProps) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  return (
    <div className={cn("space-y-4", className)}>
      <div
        className={cn(
          "flex items-start justify-between gap-4 pb-3 border-b-2 border-primary/10",
          collapsible && "cursor-pointer select-none hover:opacity-80 transition-opacity"
        )}
        onClick={() => collapsible && setIsCollapsed(!isCollapsed)}
      >
        <div className="flex-1 space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="h-1 w-1 rounded-full bg-primary/60"></div>
            <h3 className="text-lg font-semibold text-foreground">
              {title}
            </h3>
            {required && (
              <span className="text-error text-sm">*</span>
            )}
          </div>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
          {error && (
            <p className="text-sm text-error">{error}</p>
          )}
        </div>
        {collapsible && (
          <button
            type="button"
            className="shrink-0 p-1 text-muted-foreground hover:text-foreground transition-colors rounded"
            aria-label={isCollapsed ? "Expand section" : "Collapse section"}
          >
            {isCollapsed ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
      
      <div
        className={cn(
          "overflow-hidden transition-all duration-300 ease-in-out",
          isCollapsed ? "max-h-0 opacity-0" : "max-h-[5000px] opacity-100"
        )}
      >
        <div className="pt-4">
          {children}
        </div>
      </div>
    </div>
  );
}

