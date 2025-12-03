/**
 * Button Component
 * Reusable button component with variants and sizes
 * Separation of concerns: Pure UI component
 */

"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "default"
  | "secondary"
  | "outline"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "destructive"
  | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
}

/**
 * Button component
 * Reusable button with multiple variants and sizes
 */
export default function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none";
  
  const variants: Record<ButtonVariant, string> = {
    // Primary buttons - use primary color with proper contrast
    // tw-colors will automatically switch based on theme
    primary:
      "bg-primary text-primary-foreground shadow-soft hover:bg-primary-700 focus:ring-primary active:scale-[0.98]",
    default:
      "bg-primary text-primary-foreground shadow-soft hover:bg-primary-700 focus:ring-primary active:scale-[0.98]",
    secondary:
      "bg-card text-foreground border border-border hover:bg-muted focus:ring-primary",
    outline:
      "bg-transparent text-foreground border border-primary hover:bg-primary/10 focus:ring-primary",
    success:
      "bg-success text-white hover:bg-success-700 focus:ring-success shadow-soft",
    error:
      "bg-destructive text-destructive-foreground hover:bg-destructive/90 focus:ring-destructive shadow-soft",
    destructive:
      "bg-destructive text-destructive-foreground hover:bg-destructive/90 focus:ring-destructive shadow-soft",
    warning:
      "bg-warning text-foreground hover:bg-warning-600 focus:ring-warning shadow-soft",
    info:
      "bg-info text-white hover:bg-info-700 focus:ring-info shadow-soft",
    ghost:
      "bg-transparent text-foreground hover:bg-muted focus:ring-muted-foreground/40",
  };

  const sizes: Record<ButtonSize, string> = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <button
      className={cn(
        baseStyles,
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
