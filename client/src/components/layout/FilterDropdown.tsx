/**
 * FilterDropdown Component
 * Type-safe filter dropdown with proper validation
 * Separation of concerns: Pure UI component
 */

"use client";

import { useState, useEffect } from "react";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { FilterConfig, FilterOption } from "./types";

export interface FilterDropdownProps<T = string> {
  filter: FilterConfig<T>;
  value?: T;
  onChange: (value: T) => void;
  onClear?: () => void;
  className?: string;
}

/**
 * FilterDropdown component
 * Displays a filter dropdown with options
 */
export default function FilterDropdown<T = string>({
  filter,
  value,
  onChange,
  onClear,
  className,
}: FilterDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Fix hydration mismatch for Radix UI components
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const selectedOption = filter.options.find((opt) => opt.value === value);
  const hasValue = value !== undefined && value !== filter.defaultValue;

  const handleSelect = (optionValue: T) => {
    onChange(optionValue);
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onClear) {
      onClear();
    } else if (filter.defaultValue !== undefined) {
      onChange(filter.defaultValue);
    }
    setOpen(false);
  };

  const buttonContent = (
    <button
      className={cn(
        "flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm",
        "hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        hasValue && "border-primary",
        className
      )}
    >
      <span className="text-muted-foreground">{filter.label}:</span>
      <span className="font-medium">
        {selectedOption?.label || filter.placeholder || "All"}
      </span>
      {hasValue && onClear && (
        <span
          onClick={handleClear}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleClear(e as any);
            }
          }}
          role="button"
          tabIndex={0}
          className="ml-1 rounded p-0.5 hover:bg-muted cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
          aria-label="Clear filter"
        >
          <X className="h-3 w-3" />
        </span>
      )}
      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );

  if (!isMounted) {
    return buttonContent;
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        {buttonContent}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>{filter.label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {filter.options.map((option) => {
          const isSelected = value === option.value;
          const isDisabled = option.disabled;

          return (
            <DropdownMenuItem
              key={String(option.value)}
              onClick={() => !isDisabled && handleSelect(option.value)}
              disabled={isDisabled}
              className={cn(
                "cursor-pointer",
                isSelected && "bg-primary/10 font-medium",
                isDisabled && "opacity-50 cursor-not-allowed"
              )}
            >
              <span className="flex-1">{option.label}</span>
              {option.count !== undefined && (
                <span className="text-xs text-muted-foreground">
                  ({option.count})
                </span>
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}




