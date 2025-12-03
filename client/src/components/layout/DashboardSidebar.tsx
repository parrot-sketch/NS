"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks";
import { useOnboarding } from "@/hooks/useOnboarding";
import { X, Plus } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useNavigationStructure } from "./hooks/useNavigationStructure";
import { useNavigation } from "./hooks/useNavigation";
import NavItemButton from "./components/NavItemButton";
import NavSectionHeader from "./components/NavSectionHeader";
import { getInitials } from "./utils/formatters";

interface DashboardSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DashboardSidebar({
  isOpen,
  onClose,
}: DashboardSidebarProps) {
  const router = useRouter();
  const { user, checkPermission, isLoading } = useAuth();
  const { progress } = useOnboarding();
  const [isMounted] = useState(true);

  const { navigationSections, standaloneNavItems } =
    useNavigationStructure(isMounted);
  const {
    expandedSections,
    toggleSection,
    isNavItemActive,
    hasActiveItem,
    filteredSections,
  } = useNavigation(navigationSections, isMounted);

  const filteredStandaloneItems = standaloneNavItems.filter((item) => {
    if (!item.permission) return true;
    return checkPermission(item.permission);
  });

  if (isLoading) {
    return null;
  }

  const isItemDisabledByOnboarding = (section: string, href: string) => {
    const isItemsMain = section === "Items" && href === "/items";
    if (isItemsMain) return false;

    const isInventory = section === "Inventory" && progress.inventory?.stock;
    if (isInventory) return false;

    const isPurchasesVendors =
      section === "Purchases" && href === "/purchases/vendors";
    if (isPurchasesVendors) return !progress.purchases;

    const isPurchases = section === "Purchases" && progress.purchases;
    if (isPurchases) return false;

    const isSalesCustomers =
      section === "Sales" && href === "/sales/customers";
    if (isSalesCustomers) return !progress.sales;

    const isSales = section === "Sales" && progress.sales;
    if (isSales) return false;

    return true;
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-64 transform colored-sidebar border-r transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Accent stripe */}
      <div
        className="absolute left-0 top-0 h-full w-1 lg:block dark:hidden sidebar-accent-stripe"
        aria-hidden
      />

      <div className="flex h-full flex-col">
        {/* Logo/Brand */}
        <div className="flex h-16 items-center justify-between colored-sidebar px-6">
          <Logo size="lg" href="/" />
          <button
            onClick={onClose}
            className="lg:hidden text-[var(--sidebar-icon)] hover:text-[var(--sidebar-accent)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 text-[var(--sidebar-icon)] px-3 py-4 overflow-y-auto">
          {/* Standalone items */}
          {filteredStandaloneItems.map((item) => (
            <NavItemButton
              key={item.name}
              item={item}
              isActive={isNavItemActive(item.href)}
              isDisabled={item.href !== "/"}
              onClick={() => {
                router.push(item.href);
                onClose();
              }}
              isMounted={isMounted}
            />
          ))}

          {/* Expandable sections */}
          {filteredSections.map((section) => (
            <div key={section.name} className="space-y-1">
              <NavSectionHeader
                section={section}
                isExpanded={expandedSections.has(section.name)}
                hasActive={hasActiveItem(section)}
                onToggle={() => toggleSection(section.name)}
                isMounted={isMounted}
              />

              {expandedSections.has(section.name) && (
                <div className="ml-4 space-y-1 border-l border-border pl-2">
                  {section.items.map((item) => (
                    <div
                      key={item.name}
                      className="group flex items-center gap-2"
                    >
                      <NavItemButton
                        item={item}
                        isActive={isNavItemActive(item.href)}
                        isDisabled={isItemDisabledByOnboarding(
                          section.name,
                          item.href
                        )}
                        onClick={() => {
                          router.push(item.href);
                          onClose();
                        }}
                        isMounted={isMounted}
                        isNested
                      />
                      {!isItemDisabledByOnboarding(section.name, item.href) &&
                        item.quickAction &&
                        (!item.quickAction.permission ||
                          checkPermission(item.quickAction.permission)) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(item.quickAction!.href);
                              onClose();
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                            title={`Quick create ${item.name}`}
                          >
                            <Plus className="h-4 w-4 nav-icon-blend" />
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* User info (mobile) */}
        <div className="border-t border-border p-4 lg:hidden">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src="" />
              <AvatarFallback>{getInitials(user?.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {user?.name || "User"}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {user?.email}
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
