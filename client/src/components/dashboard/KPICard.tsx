/**
 * KPI Card Component
 * Displays a key performance indicator with value, label, and optional trend
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string | number;
  description?: string;
  trend?: {
    value: number;
    label: string;
  };
  icon?: React.ReactNode;
  variant?: "default" | "success" | "warning" | "error" | "info";
}

export default function KPICard({
  title,
  value,
  description,
  trend,
  icon,
  variant = "default",
}: KPICardProps) {
  const variantStyles = {
    default: "border-border",
    success: "border-success-500/50 bg-success-50/50 dark:bg-success-950/20", // Pistachio
    warning: "border-warning-500/50 bg-warning-50/50 dark:bg-warning-950/20", // Saffron
    error: "border-error-500/50 bg-error-50/50 dark:bg-error-950/20", // Imperial Red
    info: "border-info-500/50 bg-info-50/50 dark:bg-info-950/20", // Dark Cyan
  };

  const getTrendIcon = () => {
    if (!trend) return null;
    if (trend.value > 0) {
      return <TrendingUp className="h-4 w-4 text-success-600" />;
    } else if (trend.value < 0) {
      return <TrendingDown className="h-4 w-4 text-error-600" />;
    }
    return <Minus className="h-4 w-4 text-muted-foreground" />;
  };

  const getTrendColor = () => {
    if (!trend) return "";
    if (trend.value > 0) return "text-success-600";
    if (trend.value < 0) return "text-error-600";
    return "text-muted-foreground";
  };

  return (
    <Card className={cn("transition-all hover:shadow-md", variantStyles[variant])}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
        {trend && (
          <div className={cn("flex items-center gap-1 mt-2 text-xs", getTrendColor())}>
            {getTrendIcon()}
            <span>
              {Math.abs(trend.value)}% {trend.label}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

