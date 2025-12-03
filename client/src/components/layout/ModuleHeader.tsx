/**
 * ModuleHeader Component
 * Main header component for module pages
 * Orchestrates SearchBar, FilterDropdown, Actions, and Breadcrumbs
 * Separation of concerns: Composes smaller components, handles layout only
 */

"use client";

import { useMemo, useState, useEffect } from "react";
import React, { isValidElement } from "react";
import { List, Grid, LayoutGrid } from "lucide-react";
import { useAuth } from "@/hooks";
import { cn } from "@/lib/utils";
import SearchBar from "./SearchBar";
import FilterDropdown from "./FilterDropdown";
import Breadcrumbs from "./Breadcrumbs";
import Button from "@/components/ui/Button";
import type {
  ModuleHeaderProps,
  ActionButton,
  ViewType,
} from "./types";
import type { ComponentType } from "react";

const viewIcons: Record<ViewType, React.ComponentType<{ className?: string }>> = {
  list: List,
  grid: Grid,
  kanban: LayoutGrid,
};

/**
 * ModuleHeader component
 * Provides consistent header for all module pages
 */
export default function ModuleHeader({
  title,
  subtitle,
  description,
  actionButtons,
  primaryActions: primaryActionsProp,
  secondaryActions: secondaryActionsProp,
  search,
  filters = [],
  viewOptions,
  actions = [],
  stats,
  breadcrumbs,
  className,
}: ModuleHeaderProps) {
  const { checkPermission } = useAuth();
  const subtitleText = subtitle ?? description;
  const mergedActions = [
    ...actions,
    ...(actionButtons ?? []),
    ...(primaryActionsProp ?? []).map((action) => ({
      variant: action.variant ?? "primary",
      ...action,
    })),
    ...(secondaryActionsProp ?? []).map((action) => ({
      variant: action.variant ?? "outline",
      ...action,
    })),
  ];
  // Track if we're on the client side to safely render component icons
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
  }, []);

  const renderActionIcon = (icon: ActionButton["icon"]) => {
    if (!icon) return null;

    // If it's already a React element (JSX), only render on client
    if (isValidElement(icon)) {
      if (!isClient) {
        return null;
      }
      return icon;
    }

    // Handle function components and forwardRef/memo objects (with a render function)
    if (
      typeof icon === "function" ||
      (typeof icon === "object" &&
        icon !== null &&
        "render" in icon &&
        typeof (icon as any).render === "function")
    ) {
      if (!isClient) {
        return null;
      }
      const IconComponent = icon as ComponentType<{ className?: string }>;
      return <IconComponent className="h-4 w-4" />;
    }

    // Fallback for plain strings/numbers/etc.
    return icon;
  };

  // Filter actions based on permissions
  const visibleActions = useMemo(() => {
    return mergedActions.filter((action) => {
      if (action.disabled) return false;
      if (!action.permission) return true;
      return checkPermission(action.permission as any);
    });
  }, [mergedActions, checkPermission]);

  // Separate primary and secondary actions
  const primaryActions = useMemo(() => {
    return visibleActions.filter((action) => action.variant === "primary" || !action.variant);
  }, [visibleActions]);

  const secondaryActions = useMemo(() => {
    return visibleActions.filter((action) => action.variant !== "primary" && action.variant);
  }, [visibleActions]);

  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-b border-border bg-card px-4 py-4 lg:px-6",
        className
      )}
    >
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs items={breadcrumbs} />
      )}

      {/* Row 1: Title + Primary Actions + View Toggles */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Title section */}
        <div className="flex-1">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          {subtitleText && (
            <p className="mt-1 text-sm text-muted-foreground">{subtitleText}</p>
          )}
        </div>

        {/* Primary actions and view toggles */}
        <div className="flex items-center gap-2">
          {/* Primary action buttons */}
          {primaryActions.length > 0 && (
            <div className="flex gap-2">
              {primaryActions.map((action, index) => (
                <Button
                  key={index}
                  variant={action.variant || "primary"}
                  onClick={action.onClick}
                  disabled={action.disabled}
                  title={action.tooltip}
                >
                  {action.icon && (
                    <span className="mr-2">{renderActionIcon(action.icon)}</span>
                  )}
                  {action.label}
                </Button>
              ))}
            </div>
          )}

          {/* View options */}
          {viewOptions && (
            <div className="flex items-center gap-1 rounded-lg border border-border p-1">
              {viewOptions.options.map((view) => {
                const Icon = viewIcons[view];
                const isActive = viewOptions.current === view;

                return (
                  <button
                    key={view}
                    onClick={() => viewOptions.onChange(view)}
                    className={cn(
                      "rounded p-2 transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                    title={`Switch to ${view} view`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Search + Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Search bar - takes available space */}
        {search && (
          <div className="flex-1">
            <SearchBar
              placeholder={search.placeholder}
              value={search.value}
              onChange={search.onChange}
              shortcut={search.shortcut}
              onSearch={search.onSearch}
            />
          </div>
        )}

        {/* Filters - grouped and wrapped */}
        {filters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((filter) => (
              <FilterDropdown
                key={filter.key}
                filter={filter}
                value={filter.value ?? filter.defaultValue}
                onChange={filter.onChange || ((value) => {
                  // Default handler - parent should provide onChange via filter config
                  console.warn(`Filter ${filter.key} onChange not provided`);
                })}
                onClear={filter.onClear}
              />
            ))}
          </div>
        )}
      </div>

      {/* Row 3: Stats + Secondary Actions */}
      {(((stats?.length ?? 0) > 0) || secondaryActions.length > 0) && (
        <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Stats */}
          {stats && stats.length > 0 && (
            <div className="flex flex-wrap gap-4">
              {stats.map((stat, index) => (
                <div key={index} className="flex items-center gap-2">
                  {stat.icon && <span className="text-muted-foreground">{stat.icon}</span>}
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-lg font-semibold text-foreground">
                      {stat.value}
                    </p>
                  </div>
                  {stat.trend && (
                    <span
                      className={cn(
                        "text-xs",
                        stat.trend.isPositive
                          ? "text-green-600"
                          : "text-red-600"
                      )}
                    >
                      {stat.trend.isPositive ? "+" : ""}
                      {stat.trend.value}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Secondary action buttons */}
          {secondaryActions.length > 0 && (
            <div className="flex gap-2">
              {secondaryActions.map((action, index) => (
                <Button
                  key={index}
                  variant={action.variant || "outline"}
                  onClick={action.onClick}
                  disabled={action.disabled}
                  title={action.tooltip}
                >
              {action.icon && (
                <span className="mr-2">{renderActionIcon(action.icon)}</span>
              )}
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

