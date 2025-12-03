/**
 * ConfirmDialog Component
 * Modern confirmation dialog for user actions
 */

"use client";

import { Fragment } from "react";
import { X, AlertTriangle, CheckCircle, Info, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "./Button";

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive" | "warning" | "info";
  icon?: React.ReactNode;
  isLoading?: boolean;
  disabled?: boolean; // Disable confirm button (e.g., when validation fails)
  children?: React.ReactNode;
}

const variantConfig = {
  default: {
    icon: <Info className="h-5 w-5 text-primary" />,
    confirmVariant: "primary" as const,
  },
  destructive: {
    icon: <AlertCircle className="h-5 w-5 text-destructive" />,
    confirmVariant: "destructive" as const,
  },
  warning: {
    icon: <AlertTriangle className="h-5 w-5 text-warning" />,
    confirmVariant: "warning" as const,
  },
  info: {
    icon: <CheckCircle className="h-5 w-5 text-info" />,
    confirmVariant: "primary" as const,
  },
};

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  icon,
  isLoading = false,
  disabled = false,
  children,
}: ConfirmDialogProps) {
  if (!open) return null;

  const config = variantConfig[variant];
  const displayIcon = icon || config.icon;

  const handleConfirm = async () => {
    if (disabled) return; // Don't proceed if disabled (validation failed)
    
    try {
      await onConfirm();
      // Dialog will be closed by parent component on success
    } catch (error) {
      // Error handling is done in the parent component
      // Don't close dialog on error - let parent handle it
      console.error("Confirm action failed:", error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div className="relative z-50 w-full max-w-md mx-4">
        <div className="bg-card rounded-lg border border-border shadow-xl">
          {/* Header */}
          <div className="flex items-start gap-4 p-6 border-b border-border">
            <div className="shrink-0 mt-0.5">
              {displayIcon}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-foreground">
                {title}
              </h3>
              {description && (
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              className="shrink-0 p-1 text-muted-foreground hover:text-foreground transition-colors rounded"
              disabled={isLoading}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Content */}
          {children && (
            <div className="p-6">
              {children}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-border bg-muted/30">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              {cancelLabel}
            </Button>
            <Button
              variant={config.confirmVariant}
              onClick={handleConfirm}
              disabled={isLoading || disabled}
            >
              {isLoading ? "Processing..." : confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

