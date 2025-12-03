"use client";

/**
 * PurchasesOnboardingStep
 * Inline onboarding for the Purchases module.
 *
 * This is a lightweight, data-driven step that:
 * - Summarizes existing vendors, purchase orders, and bills
 * - Guides the user to the dedicated Purchase Setup Wizard
 * - Provides quick links into vendors / orders when needed
 *
 * All heavy business logic stays in the existing services and forms.
 */

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Store, ClipboardList, FileText, Info } from "lucide-react";
import Button from "@/components/ui/Button";
import { supplierService } from "@/services/supplierService";
import { orderService } from "@/services/orderService";
import { billService } from "@/services/billService";

interface PurchasesOnboardingStepProps {
  onCompleted?: () => void;
}

export default function PurchasesOnboardingStep({
  onCompleted,
}: PurchasesOnboardingStepProps) {
  const router = useRouter();

  const { data: suppliersResponse, isLoading: loadingVendors } = useQuery({
    queryKey: ["suppliers", "onboarding-summary"],
    queryFn: () => supplierService.getSuppliers({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: ordersResponse, isLoading: loadingOrders } = useQuery({
    queryKey: ["orders", "onboarding-summary"],
    queryFn: () => orderService.getOrders({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: billsResponse, isLoading: loadingBills } = useQuery({
    queryKey: ["bills", "onboarding-summary"],
    queryFn: () => billService.getBills({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const loading = loadingVendors || loadingOrders || loadingBills;

  const vendorsCount = useMemo(() => {
    if (!suppliersResponse) return 0;
    // supplierService returns a paginated response with items[]
    return suppliersResponse.items?.length ?? 0;
  }, [suppliersResponse]);

  const ordersCount = useMemo(() => {
    if (!ordersResponse) return 0;
    if ("items" in ordersResponse && Array.isArray(ordersResponse.items)) {
      return ordersResponse.items.length;
    }
    return 0;
  }, [ordersResponse]);

  const billsCount = useMemo(() => {
    if (!billsResponse) return 0;
    if ("bills" in billsResponse && Array.isArray(billsResponse.bills)) {
      return billsResponse.bills.length;
    }
    return 0;
  }, [billsResponse]);

  const handleStartSetup = () => {
    router.push("/purchases/setup");
  };

  const handleGoToVendors = () => {
    router.push("/purchases/vendors");
  };

  const handleGoToOrders = () => {
    router.push("/purchases/orders");
  };

  const handleGoToBills = () => {
    router.push("/purchases/bills");
  };

  const handleComplete = () => {
    onCompleted?.();
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card/70 p-5 text-sm text-muted-foreground">
        Loading purchase data…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card/70 p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Info className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">
              Configure the Purchases module
            </h3>
            <p className="text-xs text-muted-foreground">
              Vendors, purchase orders, and bills are the backbone of your
              inbound stock. Use the purchases setup wizard to ensure every
              receipt is tied to a vendor and fully auditable from day one.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <Store className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">Vendors</span>
          </div>
          <p className="text-muted-foreground">
            {vendorsCount} vendor{vendorsCount === 1 ? "" : "s"} configured.
          </p>
          <p className="mt-1 text-muted-foreground">
            Vendors power purchase orders, bills, and payments. Start by
            capturing your key suppliers.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              Purchase Orders
            </span>
          </div>
          <p className="text-muted-foreground">
            {ordersCount} purchase order{ordersCount === 1 ? "" : "s"} created.
          </p>
          <p className="mt-1 text-muted-foreground">
            Purchase orders define what you expect to receive and at what cost.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">Bills</span>
          </div>
          <p className="text-muted-foreground">
            {billsCount} bill{billsCount === 1 ? "" : "s"} recorded.
          </p>
          <p className="mt-1 text-muted-foreground">
            Bills link vendor charges to received inventory, keeping finance and
            stock in sync.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-muted-foreground">
          Use the purchases setup wizard for a guided flow, or jump directly
          into vendors, purchase orders, or bills. This step simply confirms
          that your inbound purchasing workflows are ready for daily use.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleStartSetup}
          >
            Open Purchases Setup Wizard
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGoToVendors}
          >
            Vendors
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGoToOrders}
          >
            Purchase Orders
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGoToBills}
          >
            Bills
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleComplete}
          >
            Mark Purchases as Configured
          </Button>
        </div>
      </div>
    </div>
  );
}



