/**
 * Step 2: Add Products
 * Quick add products or skip to set stock later
 * Ensures accounts are set up before product creation
 */

"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { accountService } from "@/services/accountService";
import Button from "@/components/ui/Button";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface Step2ProductsProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

export default function Step2Products({ onComplete, onSkip }: Step2ProductsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Check if user is returning from product form (via URL or session storage)
  const isReturning = searchParams.get("step") === "products" || 
    (typeof window !== "undefined" && sessionStorage.getItem("inventory-setup-products-visited") === "true");

  // Check if accounts are set up
  const { data: setupStatus, isLoading: isLoadingStatus } = useQuery({
    queryKey: ["accounts", "setup-status"],
    queryFn: () => accountService.getSetupStatus(),
    staleTime: 5 * 60 * 1000,
  });

  // Auto-setup accounts if needed
  const setupMutation = useMutation({
    mutationFn: () => accountService.ensureEssentialAccounts(),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["accounts", "setup-status"] });
      
      if (data.created > 0) {
        toast.success("Accounts configured!", {
          description: `Created ${data.created} essential account${data.created !== 1 ? 's' : ''} for your products.`,
        });
      }
      
      // Navigate to product form after accounts are ready
      setHasRedirected(true);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("inventory-setup-products-visited", "true");
      }
      router.push("/items/new?returnTo=/inventory/setup&step=products");
    },
    onError: (error: any) => {
      toast.error("Failed to setup accounts", {
        description: error?.message || "An error occurred during account setup",
      });
    },
  });

  // Auto-setup accounts if missing, then navigate (only on first load, not when returning)
  useEffect(() => {
    if (isReturning || hasRedirected) return; // Don't auto-redirect if user is returning
    if (isLoadingStatus) return;
    if (!setupStatus) return; // Wait for status to load

    if (!setupStatus.isComplete) {
      // Auto-setup accounts if not already in progress
      if (!setupMutation.isPending && !setupMutation.isSuccess) {
        setupMutation.mutate();
      }
    } else {
      // Accounts are ready, navigate to product form immediately
      const timer = setTimeout(() => {
        setHasRedirected(true);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("inventory-setup-products-visited", "true");
        }
        router.push("/items/new?returnTo=/inventory/setup&step=products");
      }, 500); // Small delay to show the success message
      
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupStatus?.isComplete, isLoadingStatus, setupMutation.isPending, setupMutation.isSuccess, isReturning, hasRedirected]);

  const handleSkip = () => {
    onComplete({ products: [] });
    onSkip();
  };

  // Show loading state while checking/setting up accounts
  if (isLoadingStatus || setupMutation.isPending) {
    return (
      <div className="space-y-6">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">
                {setupMutation.isPending ? "Setting up accounts..." : "Checking accounts..."}
              </p>
              <p className="text-xs text-muted-foreground">
                Ensuring all essential accounts are configured for your products
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show status if accounts are not complete
  if (setupStatus && !setupStatus.isComplete) {
    return (
      <div className="space-y-6">
        <div className="bg-warning/5 border-l-4 border-warning rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-1">
                Accounts Setup Required
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                {setupStatus.totalExisting} of {setupStatus.totalRequired} essential accounts are ready. 
                Setting up missing accounts automatically...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Accounts are ready - show message and allow user to proceed
  return (
    <div className="space-y-6">
      {setupStatus?.isComplete && (
        <div className="bg-success/5 border-l-4 border-success rounded-lg p-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-success" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Accounts Ready
              </p>
              <p className="text-xs text-muted-foreground">
                All {setupStatus.totalRequired} essential accounts are configured.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="py-12 text-center space-y-6">
        <div>
          <h3 className="text-xl font-semibold mb-2">Add Your Products</h3>
          <p className="text-muted-foreground mb-4">
            {isReturning 
              ? "You can add more products anytime from the Items page. Ready to continue?"
              : "Click the button below to add your first product. Accounts are automatically linked to track financial transactions."}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          {!isReturning && !hasRedirected && (
            <Button 
              variant="primary" 
              onClick={() => {
                setHasRedirected(true);
                if (typeof window !== "undefined") {
                  sessionStorage.setItem("inventory-setup-products-visited", "true");
                }
                router.push("/items/new?returnTo=/inventory/setup&step=products");
              }}
            >
              Add Product
            </Button>
          )}
          <Button variant="outline" onClick={handleSkip}>
            {isReturning ? "Continue to Next Step" : "Skip for Now"}
          </Button>
        </div>
      </div>
    </div>
  );
}

