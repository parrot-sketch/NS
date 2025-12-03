/**
 * Expiration Alert Component
 * Displays expiration warnings with color-coded alerts
 * Separation of concerns: Pure UI component
 */

"use client";

import { AlertCircle, CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { calculateExpirationAlert, type ExpirationAlert } from "@/features/items/types/medical";

export interface ExpirationAlertProps {
  expiryDate?: string;
  className?: string;
  showIcon?: boolean;
  compact?: boolean;
}

/**
 * ExpirationAlert component
 * Shows color-coded expiration warnings
 */
export default function ExpirationAlert({
  expiryDate,
  className,
  showIcon = true,
  compact = false,
}: ExpirationAlertProps) {
  const alert = calculateExpirationAlert(expiryDate);

  if (!alert) return null;

  const iconMap = {
    expired: <XCircle className="h-4 w-4" />,
    warning: <AlertCircle className="h-4 w-4" />,
    caution: <AlertTriangle className="h-4 w-4" />,
    good: <CheckCircle className="h-4 w-4" />,
  };

  const colorMap = {
    expired: "bg-error/10 text-error border-error/20",
    warning: "bg-warning/10 text-warning border-warning/20",
    caution: "bg-warning/5 text-warning border-warning/10",
    good: "bg-success/10 text-success border-success/20",
  };

  if (compact) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
          colorMap[alert.level],
          className
        )}
        title={alert.message}
      >
        {showIcon && iconMap[alert.level]}
        {alert.level === "expired" && "Expired"}
        {alert.level === "warning" && `${alert.daysUntilExpiry}d`}
        {alert.level === "caution" && `${alert.daysUntilExpiry}d`}
        {alert.level === "good" && "OK"}
      </span>
    );
  }

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border p-3",
        colorMap[alert.level],
        className
      )}
    >
      {showIcon && <div className="shrink-0 mt-0.5">{iconMap[alert.level]}</div>}
      <div className="flex-1 space-y-0.5">
        <p className="text-sm font-medium">{alert.message}</p>
        {alert.actionRequired && (
          <p className="text-xs opacity-80">Action required</p>
        )}
      </div>
    </div>
  );
}

















