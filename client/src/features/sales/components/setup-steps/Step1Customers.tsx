/**
 * Step 1: Add Customers
 * Primary action: Create a customer
 * Secondary actions: Create Sales Order, Create Invoice
 */

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { customerService } from "@/services/customerService";

interface Step1CustomersProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step1Customers({ onComplete, onSkip }: Step1CustomersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Check if user is returning from customer form
  const isReturning = searchParams.get("step") === "customers" || 
    (typeof window !== "undefined" && sessionStorage.getItem("sales-setup-customers-visited") === "true");

  // Check if customers exist
  const { data: customersResponse } = useQuery({
    queryKey: ["customers", "setup-check"],
    queryFn: () => customerService.getCustomers({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const customers = customersResponse?.items || [];
  const hasCustomers = customers.length > 0;

  const handleCreateCustomer = () => {
    setHasRedirected(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("sales-setup-customers-visited", "true");
    }
    router.push("/sales/customers/new?returnTo=/sales/setup&step=customers");
  };

  const handleCreateSalesOrder = () => {
    router.push("/sales/orders/new?returnTo=/sales/setup&step=orders");
  };

  const handleCreateInvoice = () => {
    router.push("/sales/invoices/new?returnTo=/sales/setup&step=invoices");
  };

  return (
    <div className="space-y-6">
      <div className="bg-info/5 border-l-2 border-info rounded p-3 mb-6">
        <p className="text-sm text-foreground">
          <strong>Get started:</strong> Prepare to sell items by adding customers in your inventory system. You can also create a sales order and send an invoice to your customers when they purchase items.
        </p>
      </div>

      {hasCustomers && (
        <div className="bg-success/5 border-l-4 border-success rounded-lg p-4 mb-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-success" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Great! You have {customers.length} customer{customers.length !== 1 ? "s" : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                {isReturning 
                  ? "Ready to continue to the next step?"
                  : "You can add more customers or continue to sales orders."}
              </p>
            </div>
          </div>
        </div>
      )}

      {hasCustomers && (
        <div className="space-y-2 mb-6">
          {customers.slice(0, 3).map((customer) => (
            <div
              key={customer.id}
              className="flex items-center justify-between p-3 border border-border rounded-lg bg-card"
            >
              <div>
                <div className="font-medium">{customer.displayName}</div>
                <div className="text-sm text-muted-foreground">
                  {customer.email || customer.workPhone || "No contact info"}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="py-12 text-center space-y-6">
        <div>
          <h3 className="text-xl font-semibold mb-2">Add Your Customers</h3>
          <p className="text-muted-foreground">
            {isReturning
              ? "You can add more customers anytime from the Customers page. Ready to continue?"
              : hasCustomers
              ? "Create customer contacts to track your sales and manage customer transactions."
              : "Create customer contacts to track your sales and manage customer transactions."}
          </p>
        </div>
        
        <div className="flex items-center justify-center gap-3">
          {!isReturning && !hasRedirected && (
            <Button variant="primary" onClick={handleCreateCustomer}>
              <Plus className="h-4 w-4 mr-2" />
              {hasCustomers ? "Add Another Customer" : "Create a Customer"}
            </Button>
          )}
          <Button variant="outline" onClick={onSkip}>
            {isReturning || hasCustomers ? "Continue to Next Step" : "Skip for Now"}
          </Button>
        </div>

        {!isReturning && (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground pt-4 border-t border-border">
            <button
              onClick={() => router.push("/sales/orders/new?returnTo=/sales/setup&step=orders")}
              className="text-primary hover:underline"
            >
              Create a Sales Order
            </button>
            <span className="text-muted-foreground">|</span>
            <button
              onClick={() => router.push("/sales/invoices/new?returnTo=/sales/setup&step=invoices")}
              className="text-primary hover:underline"
            >
              Create an invoice
            </button>
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          You can always add more customers later from the Customers page.
        </p>
      </div>
    </div>
  );
}



