/**
 * Step 3: Invoices
 * Primary action: Create an invoice
 */

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { invoiceService } from "@/services/invoiceService";
import { format } from "date-fns";

interface Step3InvoicesProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step3Invoices({ onComplete, onSkip }: Step3InvoicesProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Check if user is returning from invoice form
  const isReturning = searchParams.get("step") === "invoices" || 
    (typeof window !== "undefined" && sessionStorage.getItem("sales-setup-invoices-visited") === "true");

  const { data: invoicesResponse, isLoading } = useQuery({
    queryKey: ["invoices", "setup-check"],
    queryFn: () => invoiceService.getInvoices({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const invoices = invoicesResponse?.items || [];
  const hasInvoices = invoices.length > 0;

  const handleCreateInvoice = () => {
    setHasRedirected(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("sales-setup-invoices-visited", "true");
    }
    router.push("/sales/invoices/new?returnTo=/sales/setup&step=invoices");
  };

  return (
    <div className="space-y-6">
      <div className="bg-info/5 border-l-2 border-info rounded p-3 mb-6">
        <p className="text-sm text-foreground">
          <strong>Invoices:</strong> Record invoices from customers after delivering goods to track accounts receivable.
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center">
          <div className="text-sm text-muted-foreground">Loading invoices...</div>
        </div>
      ) : hasInvoices ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span>You have {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="space-y-2">
            {invoices.slice(0, 5).map((invoice) => (
              <div
                key={invoice.id}
                className="flex items-center justify-between p-3 border border-border rounded-lg bg-card"
              >
                <div>
                  <div className="font-medium">{invoice.invoiceNumber}</div>
                  <div className="text-sm text-muted-foreground">
                    {invoice.customer?.displayName || "Unknown Customer"} • {format(new Date(invoice.invoiceDate), "MMM dd, yyyy")}
                  </div>
                </div>
                <div className="text-sm font-medium">
                  ${Number(invoice.totalAmount).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-3 pt-4">
            {!isReturning && !hasRedirected && (
              <Button variant="primary" onClick={handleCreateInvoice}>
                <Plus className="h-4 w-4 mr-2" />
                Create Another Invoice
              </Button>
            )}
            <Button variant="outline" onClick={onSkip}>
              {isReturning ? "Complete Setup" : "Complete Setup"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center space-y-6">
          <div>
            <h3 className="text-xl font-semibold mb-2">Create Invoices</h3>
            <p className="text-muted-foreground">
              Record invoices from customers after delivering goods to track accounts receivable.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            {!isReturning && !hasRedirected && (
              <Button variant="primary" onClick={handleCreateInvoice}>
                <Plus className="h-4 w-4 mr-2" />
                Create an invoice
              </Button>
            )}
            <Button variant="outline" onClick={onSkip}>
              {isReturning ? "Complete Setup" : "Skip for Now"}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            You can always create invoices later from the Invoices page.
          </p>
        </div>
      )}
    </div>
  );
}



