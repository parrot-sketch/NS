/**
 * FormField Component
 * Reusable form field wrapper with label and error
 * Separation of concerns: Pure UI component
 */

"use client";

import React from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
}

/**
 * FormField component
 * Wraps form inputs with label, error, and hint
 */
export default function FormField({
  label,
  required = false,
  error,
  hint,
  children,
  className,
  htmlFor,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-2 text-sm font-medium text-foreground"
      >
        {label}
        {required && (
          <span className="text-destructive">*</span>
        )}
      </label>
      {children}
      {hint && !error && (
        <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>{hint}</span>
        </div>
      )}
      {error && (
        <div className="flex items-start gap-1.5 text-xs text-destructive font-medium">
          <span className="inline-block w-1 h-1 mt-1.5 bg-destructive rounded-full"></span>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
