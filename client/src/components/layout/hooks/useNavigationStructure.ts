import { useMemo } from "react";
import {
  Package,
  LayoutDashboard,
  Users,
  Settings,
  Box,
  Layers,
  PackageSearch,
  MapPin,
  SlidersHorizontal,
  ShoppingCart,
  UserCircle,
  ShoppingBag,
  FileText,
  Store,
  ReceiptText,
  ClipboardList,
  FileCheck,
  Wallet,
  FileX,
  ArrowRightLeft,
} from "lucide-react";
import type { NavSection, NavItem } from "../types/navigation";

export function useNavigationStructure(isMounted: boolean) {
  const navigationSections = useMemo<NavSection[]>(() => {
    if (!isMounted) return [];

    return [
      {
        name: "Items",
        icon: Package,
        items: [
          {
            name: "Items",
            href: "/items",
            icon: Box,
            permission: "products.view",
            quickAction: { href: "/items/new", permission: "products.create" },
          },
          {
            name: "Item Groups",
            href: "/items/groups",
            icon: Layers,
            permission: "products.view",
            quickAction: {
              href: "/items/groups/new",
              permission: "products.create",
            },
          },
        ],
        permission: "products.view",
      },
      {
        name: "Inventory",
        icon: Package,
        items: [
          {
            name: "Inventory Overview",
            href: "/inventory",
            icon: PackageSearch,
            permission: "inventory.view",
          },
          {
            name: "Locations",
            href: "/inventory/locations",
            icon: MapPin,
            permission: "inventory.view",
            quickAction: {
              href: "/inventory/locations/new",
              permission: "inventory.create",
            },
          },
          {
            name: "Inventory Adjustments",
            href: "/inventory/adjustments",
            icon: SlidersHorizontal,
            permission: "inventory.view",
            quickAction: {
              href: "/inventory/adjustments/new",
              permission: "inventory.create",
            },
          },
          {
            name: "Location Transfers",
            href: "/inventory/transfers",
            icon: ArrowRightLeft,
            permission: "inventory.view",
            quickAction: {
              href: "/inventory/transfers/new",
              permission: "inventory.create",
            },
          },
        ],
        permission: "inventory.view",
      },
      {
        name: "Sales",
        icon: ShoppingCart,
        items: [
          {
            name: "Customers",
            href: "/sales/customers",
            icon: UserCircle,
            permission: "orders.view",
            quickAction: {
              href: "/sales/customers/new",
              permission: "orders.create",
            },
          },
          {
            name: "Sales Orders",
            href: "/sales/orders",
            icon: ShoppingBag,
            permission: "orders.view",
            quickAction: {
              href: "/sales/orders/new",
              permission: "orders.create",
            },
          },
          {
            name: "Invoices",
            href: "/sales/invoices",
            icon: FileText,
            permission: "orders.view",
            quickAction: {
              href: "/sales/invoices/new",
              permission: "orders.create",
            },
          },
        ],
        permission: "orders.view",
      },
      {
        name: "Purchases",
        icon: ShoppingCart,
        items: [
          {
            name: "Vendors",
            href: "/purchases/vendors",
            icon: Store,
            permission: "suppliers.view",
            quickAction: {
              href: "/purchases/vendors/new",
              permission: "suppliers.create",
            },
          },
          {
            name: "Expenses",
            href: "/purchases/expenses",
            icon: ReceiptText,
            permission: "orders.view",
            quickAction: {
              href: "/purchases/expenses/new",
              permission: "orders.create",
            },
          },
          {
            name: "Purchase Orders",
            href: "/purchases/orders",
            icon: ClipboardList,
            permission: "orders.view",
            quickAction: {
              href: "/purchases/orders/new",
              permission: "orders.create",
            },
          },
          {
            name: "Purchase Receives",
            href: "/purchases/receives",
            icon: FileCheck,
            permission: "orders.view",
            quickAction: {
              href: "/purchases/receives/new",
              permission: "orders.receive",
            },
          },
          {
            name: "Bills",
            href: "/purchases/bills",
            icon: FileText,
            permission: "orders.view",
            quickAction: {
              href: "/purchases/bills/new",
              permission: "orders.create",
            },
          },
          {
            name: "Payments Made",
            href: "/purchases/payments",
            icon: Wallet,
            permission: "orders.view",
            quickAction: {
              href: "/purchases/payments/new",
              permission: "orders.create",
            },
          },
          {
            name: "Vendor Credits",
            href: "/purchases/credits",
            icon: FileX,
            permission: "orders.view",
            quickAction: {
              href: "/purchases/credits/new",
              permission: "orders.create",
            },
          },
        ],
        permission: "orders.view",
      },
    ];
  }, [isMounted]);

  const standaloneNavItems = useMemo<NavItem[]>(() => {
    if (!isMounted) return [];

    return [
      { name: "Dashboard", href: "/", icon: LayoutDashboard },
      { name: "Users", href: "/users", icon: Users, permission: "users.view" },
      {
        name: "Settings",
        href: "/settings",
        icon: Settings,
        permission: "settings.view",
      },
    ];
  }, [isMounted]);

  return { navigationSections, standaloneNavItems };
}
