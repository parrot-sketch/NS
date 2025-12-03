import { useState, useEffect, useMemo, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks";
import type { NavSection } from "../types/navigation";

export function useNavigation(sections: NavSection[], isMounted: boolean) {
  const pathname = usePathname();
  const { checkPermission, isLoading } = useAuth();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set()
  );

  const toggleSection = (sectionName: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionName)) {
        next.delete(sectionName);
      } else {
        next.add(sectionName);
      }
      return next;
    });
  };

  const isNavItemActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const hasActiveItem = useCallback((section: NavSection) => {
    return section.items.some((item) => isNavItemActive(item.href));
  }, [pathname]);

  const filteredSections = useMemo(() => {
    if (isLoading || !isMounted) return [];

    return sections
      .filter((section) => {
        if (!section.permission) return true;
        return checkPermission(section.permission);
      })
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          if (!item.permission) return true;
          return checkPermission(item.permission);
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [checkPermission, isLoading, sections, isMounted]);

  // Auto-expand sections when pathname changes
  // Use a separate callback to avoid setState in effect
  const computeExpandedSections = useCallback(() => {
    const newExpanded = new Set<string>();
    sections.forEach((section) => {
      if (hasActiveItem(section)) {
        newExpanded.add(section.name);
      }
    });
    return newExpanded;
  }, [sections, hasActiveItem]);

  // Update expanded sections when pathname changes
  useEffect(() => {
    setExpandedSections(computeExpandedSections());
  }, [computeExpandedSections]);

  return {
    expandedSections,
    toggleSection,
    isNavItemActive,
    hasActiveItem,
    filteredSections,
  };
}
