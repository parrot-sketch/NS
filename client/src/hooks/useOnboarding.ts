/**
 * useOnboarding Hook
 * Manages onboarding progress and completion status
 */

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { referenceDataService } from "@/services/referenceDataService";
import { useItems } from "@/features/items/hooks/useItems";
import { accountService } from "@/services/accountService";
import { supplierService } from "@/services/supplierService";
import { orderService } from "@/services/orderService";
import { billService } from "@/services/billService";
import { customerService } from "@/services/customerService";
import { salesOrderService } from "@/services/salesOrderService";
import { invoiceService } from "@/services/invoiceService";
import { dispatchService } from "@/services/dispatchService";
import { locationService } from "@/services/locationService";

const ONBOARDING_STORAGE_KEY = "inventory-onboarding-progress";

export interface OnboardingProgress {
  accounts: boolean;
  locations: boolean;
  inventory: {
    reference: boolean;
    products: boolean;
    stock: boolean;
    settings: boolean;
  };
  purchases: boolean;
  sales: boolean;
  dispatch: boolean;
}

const defaultProgress: OnboardingProgress = {
  accounts: false,
  locations: false,
  inventory: {
    reference: false,
    products: false,
    stock: false,
    settings: false,
  },
  purchases: false,
  sales: false,
  dispatch: false,
};

export function useOnboarding() {
  const [progress, setProgress] = useState<OnboardingProgress>(() => {
    if (typeof window === "undefined") return defaultProgress;
    const stored = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    return stored ? JSON.parse(stored) : defaultProgress;
  });

  // Check if reference data exists
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => referenceDataService.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: units = [] } = useQuery({
    queryKey: ["units"],
    queryFn: () => referenceDataService.getUnits(),
    staleTime: 5 * 60 * 1000,
  });

  const { items = [] } = useItems({
    initialParams: { limit: 1 },
    autoFetch: true,
  });

  // Check if accounts exist
  const { data: accounts } = useQuery({
    queryKey: ["accounts", "onboarding-check"],
    queryFn: () => accountService.getAccounts({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Check if vendors exist
  const { data: suppliers } = useQuery({
    queryKey: ["suppliers", "onboarding-check"],
    queryFn: () => supplierService.getSuppliers({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Check if purchase orders exist
  const { data: orders } = useQuery({
    queryKey: ["orders", "onboarding-check"],
    queryFn: () => orderService.getOrders({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Check if bills exist
  const { data: bills } = useQuery({
    queryKey: ["bills", "onboarding-check"],
    queryFn: () => billService.getBills({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Check if customers exist
  const { data: customers } = useQuery({
    queryKey: ["customers", "onboarding-check"],
    queryFn: () => customerService.getCustomers({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Check if sales orders exist
  const { data: salesOrders } = useQuery({
    queryKey: ["sales-orders", "onboarding-check"],
    queryFn: () => salesOrderService.getSalesOrders({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Check if invoices exist
  const { data: invoices } = useQuery({
    queryKey: ["invoices", "onboarding-check"],
    queryFn: () => invoiceService.getInvoices({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Check if dispatches exist
  const { data: dispatches } = useQuery({
    queryKey: ["dispatches", "onboarding-check"],
    queryFn: () => dispatchService.getDispatches({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Check if locations exist
  const { data: locations } = useQuery({
    queryKey: ["locations", "onboarding-check"],
    queryFn: () => locationService.getAll({ limit: 1 }),
    staleTime: 5 * 60 * 1000,
  });

  // Auto-detect completion based on data
  useEffect(() => {
    const hasAccounts = !!(accounts && "items" in accounts && accounts.items?.length > 0);
    const hasReferenceData = categories.length >= 3 && units.length >= 3;
    const hasProducts = items.length > 0;
    const hasVendors = suppliers && "items" in suppliers && suppliers.items?.length > 0;
    const hasOrders = orders && "items" in orders && orders.items?.length > 0;
    const hasBills = bills && "bills" in bills && bills.bills?.length > 0;
    
    // Mark purchases complete if all three exist (vendors, orders, bills)
    const hasPurchases = hasVendors && hasOrders && hasBills;

    const hasCustomers = customers && "items" in customers && customers.items?.length > 0;
    const hasSalesOrders = salesOrders && "items" in salesOrders && salesOrders.items?.length > 0;
    const hasInvoices = invoices && "items" in invoices && invoices.items?.length > 0;
    
    // Mark sales complete if all three exist (customers, sales orders, invoices)
    const hasSales = hasCustomers && hasSalesOrders && hasInvoices;

    const hasDispatches = dispatches && "items" in dispatches && dispatches.items?.length > 0;
    const hasLocations = locations && "data" in locations && locations.data?.length > 0;

    setProgress((prev) => {
      // Automatically consider inventory "settings" complete once
      // reference, products, and stock have all been completed.
      const inventorySettingsComplete =
        prev.inventory.settings ||
        (hasReferenceData && hasProducts && prev.inventory.stock);

      const updated = {
        ...prev,
        accounts: hasAccounts,
        locations: hasLocations || prev.locations, // Don't unmark if manually marked
        inventory: {
          ...prev.inventory,
          reference: hasReferenceData,
          products: hasProducts,
          settings: inventorySettingsComplete,
        },
        purchases: hasPurchases || prev.purchases, // Don't unmark if manually marked
        sales: hasSales || prev.sales, // Don't unmark if manually marked
        dispatch: hasDispatches || prev.dispatch, // Don't unmark if manually marked
      };

      // Save to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(updated));
      }

      return updated;
    });
  }, [
    accounts?.items?.length, 
    categories.length, 
    units.length, 
    items.length,
    suppliers?.items?.length,
    orders?.items?.length,
    bills?.bills?.length,
    customers?.items?.length,
    salesOrders?.items?.length,
    invoices?.items?.length,
    dispatches?.items?.length,
    locations && "data" in locations ? locations.data?.length || 0 : 0,
  ]);

  const markStepComplete = (module: keyof OnboardingProgress, step?: string) => {
    setProgress((prev) => {
      let updated: OnboardingProgress;

      if (step && module === "inventory") {
        updated = {
          ...prev,
          inventory: {
            ...prev.inventory,
            [step]: true,
          },
        };
      } else {
        updated = {
          ...prev,
          [module]: true,
        };
      }

      // Save to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(updated));
      }

      return updated;
    });
  };

  const isInventoryComplete = () => {
    return (
      progress.inventory.reference &&
      progress.inventory.products &&
      progress.inventory.stock &&
      progress.inventory.settings
    );
  };

  const getOverallProgress = () => {
    // Accounts are auto-configured, so not counted in Getting Started progress
    const totalSteps = 8; // 1 location + 4 inventory + 3 others (accounts auto-configured)
    let completed = 0;

    // Accounts are auto-configured, so always considered complete for progress
    // (but not shown in Getting Started UI)
    if (progress.locations) completed++;
    if (progress.inventory.reference) completed++;
    if (progress.inventory.products) completed++;
    if (progress.inventory.stock) completed++;
    if (progress.inventory.settings) completed++;
    if (progress.purchases) completed++;
    if (progress.sales) completed++;
    if (progress.dispatch) completed++;

    return {
      completed,
      total: totalSteps,
      percentage: Math.round((completed / totalSteps) * 100),
    };
  };

  return {
    progress,
    markStepComplete,
    isInventoryComplete: isInventoryComplete(),
    overallProgress: getOverallProgress(),
  };
}


