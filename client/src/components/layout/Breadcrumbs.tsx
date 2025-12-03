/**
 * Breadcrumbs Component
 * Navigation breadcrumb trail
 * Separation of concerns: Pure UI component
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BreadcrumbItem } from "./types";
import type { ComponentType, ReactElement, ReactNode } from "react";
import { isValidElement } from "react";

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  showHome?: boolean;
}

/**
 * Breadcrumbs component
 * Displays navigation breadcrumb trail
 */
export default function Breadcrumbs({
  items,
  className,
  showHome = true,
}: BreadcrumbsProps) {
  const pathname = usePathname();

  const renderIcon = (icon: BreadcrumbItem["icon"]) => {
    if (!icon) return null;

    // If already a React element, normalize its className
    if (isValidElement(icon)) {
      const element = icon as ReactElement<{ className?: string }>;
      return (
        <span
          className={cn(
            "inline-flex h-4 w-4 items-center justify-center",
            element.props.className
          )}
        >
          {element}
        </span>
      );
    }

    // Handle function components and forwardRef/memo objects (with a render function)
    if (
      typeof icon === "function" ||
      (typeof icon === "object" &&
        icon !== null &&
        "render" in icon &&
        typeof (icon as any).render === "function")
    ) {
      const IconComponent = icon as ComponentType<{ className?: string }>;
      return <IconComponent className="h-4 w-4" />;
    }

    // Fallback for plain strings/numbers/etc.
    return icon as ReactNode;
  };

  const allItems: BreadcrumbItem[] = showHome
    ? [{ label: "Home", href: "/", icon: Home }, ...items]
    : items;

  if (allItems.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground",
        "bg-gradient-interaction-sunset/5 border border-border/60 rounded-full px-3 py-1.5",
        className
      )}
    >
      <ol className="flex items-center gap-2">
        {allItems.map((item, index) => {
          const isLast = index === allItems.length - 1;
          return (
            <li key={index} className="flex items-center gap-2">
              {index > 0 && (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
              {isLast ? (
                <span
                  className={cn(
                    "flex items-center gap-1.5 font-medium",
                    "text-crimson-violet"
                  )}
                >
                  {item.icon && renderIcon(item.icon)}
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href || "#"}
                  className={cn(
                    "flex items-center gap-1.5 text-muted-foreground",
                    "hover:text-complementary-orange transition-colors"
                  )}
                >
                  {item.icon && renderIcon(item.icon)}
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}












