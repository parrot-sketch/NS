"use client";

/**
 * SalesOnboardingStep
 * Inline onboarding for the Sales module.
 *
 * Lightweight, data-driven step that:
 * - Summarizes existing customers, sales orders, and invoices
 * - Guides the user to the Sales Setup Wizard
 * - Provides quick links into customers / orders / invoices
 */

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Users, ClipboardList, FileText, Info } from "lucide-react";
import Button from "@/components/ui/Button";
import { customerService } from "@/services/customerService";
import { salesOrderService } from "@/services/salesOrderService";
import { invoiceService } from "@/services/invoiceService";

interface SalesOnboardingStepProps {
  onCompleted?: () => void;
}

export default function SalesOnboardingStep({ onCompleted }: SalesOnboardingStepProps) {
  const router = useRouter();

  const { data: customersResponse, isLoading: loadingCustomers } = useQuery({
    queryKey: ["customers", "onboarding-summary"],
    queryFn: () => customerService.getCustomers({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: salesOrdersResponse, isLoading: loadingOrders } = useQuery({
    queryKey: ["sales-orders", "onboarding-summary"],
    queryFn: () => salesOrderService.getSalesOrders({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: invoicesResponse, isLoading: loadingInvoices } = useQuery({
    queryKey: ["invoices", "onboarding-summary"],
    queryFn: () => invoiceService.getInvoices({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const loading = loadingCustomers || loadingOrders || loadingInvoices;

  const customersCount = useMemo(
    () => customersResponse?.items?.length ?? 0,
    [customersResponse]
  );

  const ordersCount = useMemo(
    () => salesOrdersResponse?.items?.length ?? 0,
    [salesOrdersResponse]
  );

  const invoicesCount = useMemo(
    () => invoicesResponse?.items?.length ?? 0,
    [invoicesResponse]
  );

  const handleStartSetup = () => router.push("/sales/setup");
  const handleGoToCustomers = () => router.push("/sales/customers");
  const handleGoToOrders = () => router.push("/sales/orders");
  const handleGoToInvoices = () => router.push("/sales/invoices");

  const handleComplete = () => {
    onCompleted?.();
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card/70 p-5 text-sm text-muted-foreground">
        Loading sales data…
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
              Configure the Sales module
            </h3>
            <p className="text-xs text-muted-foreground">
              Customers, sales orders, and invoices form your outbound revenue
              workflow. Use the sales setup wizard to ensure every sale is
              tied to a customer and fully auditable.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">Customers</span>
          </div>
          <p className="text-muted-foreground">
            {customersCount} customer{customersCount === 1 ? "" : "s"} added.
          </p>
          <p className="mt-1 text-muted-foreground">
            Customers power sales orders, invoices, and payments. Start by
            capturing your key accounts.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              Sales Orders
            </span>
          </div>
          <p className="text-muted-foreground">
            {ordersCount} sales order{ordersCount === 1 ? "" : "s"} created.
          </p>
          <p className="mt-1 text-muted-foreground">
            Sales orders define what you&apos;ve promised to deliver and when.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">Invoices</span>
          </div>
          <p className="text-muted-foreground">
            {invoicesCount} invoice{invoicesCount === 1 ? "" : "s"} issued.
          </p>
          <p className="mt-1 text-muted-foreground">
            Invoices keep revenue and receivables in sync with your shipments.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-muted-foreground">
          Use the sales setup wizard for a guided flow, or jump directly into
          customers, sales orders, or invoices. This step simply confirms that
          your outbound sales workflows are ready for daily use.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleStartSetup}
          >
            Open Sales Setup Wizard
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGoToCustomers}
          >
            Customers
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGoToOrders}
          >
            Sales Orders
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGoToInvoices}
          >
            Invoices
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleComplete}
          >
            Mark Sales as Configured
          </Button>
        </div>
      </div>
    </div>
  );
}



