/**
 * Step 1: Dispatch
 * Primary action: Create a dispatch
 */

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, CheckCircle2, Package } from "lucide-react";
import Button from "@/components/ui/Button";
import { dispatchService } from "@/services/dispatchService";
import { format } from "date-fns";

interface Step1DispatchProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step1Dispatch({ onComplete, onSkip }: Step1DispatchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Check if user is returning from dispatch form
  const isReturning = searchParams.get("step") === "dispatch" || 
    (typeof window !== "undefined" && sessionStorage.getItem("dispatch-setup-visited") === "true");

  const { data: dispatchesResponse, isLoading } = useQuery({
    queryKey: ["dispatches", "setup-check"],
    queryFn: () => dispatchService.getDispatches({ limit: 5 }),
    staleTime: 5 * 60 * 1000,
  });

  const dispatches = dispatchesResponse?.items || [];
  const hasDispatches = dispatches.length > 0;

  const handleCreateDispatch = () => {
    setHasRedirected(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("dispatch-setup-visited", "true");
    }
    router.push("/dispatch/new?returnTo=/dispatch/setup&step=dispatch");
  };

  return (
    <div className="space-y-6">
      <div className="bg-info/5 border-l-2 border-info rounded p-3 mb-6">
        <p className="text-sm text-foreground">
          <strong>Dispatch:</strong> Track order fulfillment and delivery. Create dispatches for confirmed sales orders to manage shipping and delivery.
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center">
          <div className="text-sm text-muted-foreground">Loading dispatches...</div>
        </div>
      ) : hasDispatches ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span>You have {dispatches.length} dispatch{dispatches.length !== 1 ? "es" : ""}</span>
          </div>
          <div className="space-y-2">
            {dispatches.slice(0, 5).map((dispatch) => (
              <div
                key={dispatch.id}
                className="flex items-center justify-between p-3 border border-border rounded-lg bg-card"
              >
                <div>
                  <div className="font-medium">{dispatch.dispatchNumber}</div>
                  <div className="text-sm text-muted-foreground">
                    {dispatch.salesOrderNumber} • {dispatch.customerName}
                    {dispatch.dispatchDate && ` • ${format(new Date(dispatch.dispatchDate), "MMM dd, yyyy")}`}
                  </div>
                </div>
                <div className="text-sm font-medium">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    dispatch.status === "DELIVERED" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" :
                    dispatch.status === "SHIPPED" ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400" :
                    "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
                  }`}>
                    {dispatch.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="pt-4">
            <Button onClick={onComplete} className="w-full">
              Continue
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {isReturning && !hasDispatches && (
            <div className="bg-warning/5 border-l-2 border-warning rounded p-3">
              <p className="text-sm text-foreground">
                No dispatches found. Create your first dispatch to get started.
              </p>
            </div>
          )}
          <div className="py-8 text-center">
            <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No dispatches yet</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Create a dispatch to track order fulfillment and delivery.
            </p>
            <Button onClick={handleCreateDispatch} className="w-full">
              <Plus className="mr-2 h-4 w-4" />
              Create Dispatch
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}


