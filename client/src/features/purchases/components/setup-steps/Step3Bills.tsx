/**
 * Step 3: Bills
 * Create bills for vendor purchases
 */

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, FileText } from "lucide-react";
import Button from "@/components/ui/Button";
import { useBills } from "../../hooks/useBills";
import { cn } from "@/lib/utils";

interface Step3BillsProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step3Bills({ onComplete, onSkip }: Step3BillsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Check if user is returning from bill form
  const isReturning = searchParams.get("step") === "bills" || 
    (typeof window !== "undefined" && sessionStorage.getItem("purchase-setup-bills-visited") === "true");

  const { bills, isLoading } = useBills({
    params: { limit: 5, sortBy: "createdAt", sortOrder: "desc" },
  });

  const handleCreateBill = () => {
    setHasRedirected(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("purchase-setup-bills-visited", "true");
    }
    router.push("/purchases/bills/new?returnTo=/purchases/setup&step=bills");
  };

  const hasBills = bills && bills.bills.length > 0;

  return (
    <div className="space-y-6">
      <div className="bg-success/5 border-l-2 border-success rounded p-3">
        <p className="text-sm text-foreground">
          <strong>Almost done!</strong> Create bills to record what you owe vendors after receiving goods.
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center">
          <div className="text-sm text-muted-foreground">Loading bills...</div>
        </div>
      ) : hasBills ? (
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">Your Bills</h3>
            <p className="text-sm text-muted-foreground mb-4">
              You have {bills.total} bill{bills.total !== 1 ? "s" : ""} created.
            </p>
          </div>
          <div className="space-y-2">
            {bills.bills.slice(0, 5).map((bill) => (
              <div
                key={bill.id}
                className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                onClick={() => router.push(`/purchases/bills/${bill.id}`)}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <FileText className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{bill.billNumber}</p>
                    <p className="text-sm text-muted-foreground">
                      {bill.supplierName || bill.supplier?.displayName || "Unknown Vendor"} • ${bill.totalAmount.toFixed(2)}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                    bill.status === "PAID"
                      ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                      : bill.status === "UNPAID"
                      ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                      : "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                  )}
                >
                  {bill.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-3 pt-4">
            {!isReturning && !hasRedirected && (
              <Button variant="primary" onClick={handleCreateBill}>
                <Plus className="h-4 w-4 mr-2" />
                Create Another Bill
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
            <h3 className="text-xl font-semibold mb-2">Create Bills</h3>
            <p className="text-muted-foreground">
              Record bills from vendors after receiving goods to track accounts payable.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            {!isReturning && !hasRedirected && (
              <Button variant="primary" onClick={handleCreateBill}>
                <Plus className="h-4 w-4 mr-2" />
                Create a bill
              </Button>
            )}
            <Button variant="outline" onClick={onSkip}>
              {isReturning ? "Complete Setup" : "Skip for Now"}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            You can always create bills later from the Bills page.
          </p>
        </div>
      )}
    </div>
  );
}


