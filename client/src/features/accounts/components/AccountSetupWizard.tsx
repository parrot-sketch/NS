/**
 * Account Setup Wizard Component
 * Simple setup wizard to review and configure Chart of Accounts
 * Clean, professional design matching inventory setup wizard
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useOnboarding } from "@/hooks/useOnboarding";
import { useAccountsByType } from "../hooks/useAccountsByType";
import { accountService, AccountType } from "@/services/accountService";
import {
  CheckCircle2,
  Circle,
  DollarSign,
  ArrowRight,
  Plus,
  Building2,
  TrendingUp,
  TrendingDown,
  Wallet,
  Loader2,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export type AccountSetupStep = "review" | "customize";

interface AccountSetupWizardProps {
  onComplete?: () => void;
}

const STEPS: Array<{
  id: AccountSetupStep;
  title: string;
  description: string;
  icon: typeof DollarSign;
}> = [
  {
    id: "review",
    title: "Review Chart of Accounts",
    description: "Review the default accounts and add any custom accounts you need",
    icon: DollarSign,
  },
];

export default function AccountSetupWizard({ onComplete }: AccountSetupWizardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { progress, markStepComplete } = useOnboarding();
  const [currentStep, setCurrentStep] = useState<AccountSetupStep>("review");
  const [isAutoSettingUp, setIsAutoSettingUp] = useState(false);

  // Check setup status
  const { data: setupStatus, isLoading: isLoadingStatus } = useQuery({
    queryKey: ["accounts", "setup-status"],
    queryFn: () => accountService.getSetupStatus(),
    staleTime: 5 * 60 * 1000,
  });

  // Auto-setup accounts if needed
  const setupMutation = useMutation({
    mutationFn: () => accountService.ensureEssentialAccounts(),
    onMutate: () => {
      setIsAutoSettingUp(true);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["accounts", "by-type"] });
      queryClient.invalidateQueries({ queryKey: ["accounts", "setup-status"] });
      
      if (data.created > 0) {
        toast.success(`Account setup complete!`, {
          description: `Created ${data.created} account${data.created !== 1 ? 's' : ''}. ${data.existing} already existed.`,
        });
      } else {
        toast.success("All accounts are ready!", {
          description: "All essential accounts are already configured.",
        });
      }
    },
    onError: (error: any) => {
      toast.error("Failed to setup accounts", {
        description: error?.message || "An error occurred during account setup",
      });
    },
    onSettled: () => {
      setIsAutoSettingUp(false);
    },
  });

  // Auto-setup on mount if accounts are missing
  useEffect(() => {
    if (setupStatus && !setupStatus.isComplete && !isAutoSettingUp && !setupMutation.isPending) {
      setupMutation.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupStatus?.isComplete]);

  // Fetch accounts by type
  const { data: revenueAccounts = [] } = useAccountsByType({ type: AccountType.REVENUE });
  const { data: expenseAccounts = [] } = useAccountsByType({ type: AccountType.EXPENSE });
  const { data: assetAccounts = [] } = useAccountsByType({ type: AccountType.ASSET });
  const { data: liabilityAccounts = [] } = useAccountsByType({ type: AccountType.LIABILITY });

  const allAccounts = [
    ...revenueAccounts,
    ...expenseAccounts,
    ...assetAccounts,
    ...liabilityAccounts,
  ];

  const isCompleted = progress.accounts;
  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);
  const progressPercentage = isCompleted ? 100 : 50;

  const handleStepComplete = () => {
    markStepComplete("accounts");
    if (onComplete) {
      onComplete();
    } else {
      // Navigate to inventory setup
      router.push("/inventory/setup");
    }
  };

  const handleNext = () => {
    handleStepComplete();
  };

  const getAccountTypeIcon = (type: AccountType) => {
    switch (type) {
      case AccountType.REVENUE:
        return TrendingUp;
      case AccountType.EXPENSE:
        return TrendingDown;
      case AccountType.ASSET:
        return Building2;
      case AccountType.LIABILITY:
        return Wallet;
      default:
        return DollarSign;
    }
  };

  const getAccountTypeColor = (type: AccountType) => {
    switch (type) {
      case AccountType.REVENUE:
        return "text-success";
      case AccountType.EXPENSE:
        return "text-error";
      case AccountType.ASSET:
        return "text-primary";
      case AccountType.LIABILITY:
        return "text-warning";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-foreground mb-2">
            Account Setup
          </h1>
          <p className="text-muted-foreground">
            Set up your Chart of Accounts for financial tracking
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push("/accounts")}
          className="inline-flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Manage Accounts
        </Button>
      </div>

      {/* Progress Indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Setup Progress</span>
          <span className="font-medium">{Math.round(progressPercentage)}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      {/* Steps Navigation */}
      <div className="flex items-center gap-4">
        {STEPS.map((step, index) => {
          const StepIcon = step.icon;
          const isActive = currentStep === step.id;
          const stepIsCompleted = isCompleted && index <= currentStepIndex;

          return (
            <div key={step.id} className="flex items-center gap-4 flex-1">
              <div className="flex items-center gap-3 flex-1">
                <div
                  className={cn(
                    "flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors",
                    isActive
                      ? "border-primary bg-primary/10 text-primary"
                      : stepIsCompleted
                      ? "border-success bg-success/10 text-success"
                      : "border-muted bg-muted text-muted-foreground"
                  )}
                >
                  {stepIsCompleted ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <StepIcon className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1">
                  <div
                    className={cn(
                      "font-medium text-sm",
                      isActive && "text-primary",
                      stepIsCompleted && "text-success"
                    )}
                  >
                    {step.title}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {step.description}
                  </div>
                </div>
              </div>
              {index < STEPS.length - 1 && (
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
          );
        })}
      </div>

      {/* Step Content */}
      <div className="bg-card border border-border rounded-lg p-6">
        {currentStep === "review" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-2">Chart of Accounts</h2>
              <p className="text-muted-foreground mb-4">
                Your system automatically configures all essential accounts for medical inventory management. Review them below and add any custom accounts you need.
              </p>
              
              {/* Auto-Setup Status */}
              {(isAutoSettingUp || isLoadingStatus) && (
                <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Setting up accounts...
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Creating essential accounts for your medical facility
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {setupStatus && !isAutoSettingUp && !isLoadingStatus && (
                <div className={cn(
                  "border-l-4 rounded-lg p-4 mb-6",
                  setupStatus.isComplete 
                    ? "bg-success/5 border-success" 
                    : "bg-warning/5 border-warning"
                )}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground mb-1">
                        {setupStatus.isComplete ? "✅ All Accounts Ready" : "⚠️ Setup In Progress"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {setupStatus.isComplete 
                          ? `All ${setupStatus.totalRequired} essential accounts are configured.`
                          : `${setupStatus.totalExisting} of ${setupStatus.totalRequired} accounts ready. ${setupStatus.missing.length} missing.`
                        }
                      </p>
                    </div>
                    {!setupStatus.isComplete && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setupMutation.mutate()}
                        disabled={setupMutation.isPending}
                        className="inline-flex items-center gap-2"
                      >
                        {setupMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Setting up...
                          </>
                        ) : (
                          "Setup Now"
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
                <p className="text-sm font-medium text-foreground mb-2">
                  💡 How It Works
                </p>
                <p className="text-sm text-muted-foreground mb-2">
                  The system automatically creates all essential accounts needed for:
                </p>
                <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1 ml-2">
                  <li>Product management (Items workflow)</li>
                  <li>Purchase operations (Vendors, Orders, Bills, Payments)</li>
                  <li>Sales operations (Customers, Invoices, Payments - future)</li>
                  <li>Inventory tracking (Adjustments, Stock Management - future)</li>
                  <li>Financial reporting (All workflows)</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-2">
                  <strong>Business logic is handled automatically:</strong> When you receive inventory, create bills, or make payments, 
                  the system automatically updates the correct accounts. You just need to link accounts to products.
                </p>
              </div>
            </div>

            {/* Accounts by Type */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Revenue Accounts */}
              {revenueAccounts.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-success" />
                    <h3 className="font-semibold text-success">Revenue Accounts</h3>
                    <span className="text-xs text-muted-foreground">
                      ({revenueAccounts.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {revenueAccounts.map((account) => (
                      <div
                        key={account.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border"
                      >
                        <div>
                          <div className="font-medium text-sm">{account.name}</div>
                          <div className="text-xs text-muted-foreground">
                            Code: {account.code}
                          </div>
                        </div>
                        {account.description && (
                          <div className="text-xs text-muted-foreground max-w-xs truncate">
                            {account.description}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Expense Accounts */}
              {expenseAccounts.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-error" />
                    <h3 className="font-semibold text-error">Expense Accounts</h3>
                    <span className="text-xs text-muted-foreground">
                      ({expenseAccounts.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {expenseAccounts.map((account) => (
                      <div
                        key={account.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border"
                      >
                        <div>
                          <div className="font-medium text-sm">{account.name}</div>
                          <div className="text-xs text-muted-foreground">
                            Code: {account.code}
                          </div>
                        </div>
                        {account.description && (
                          <div className="text-xs text-muted-foreground max-w-xs truncate">
                            {account.description}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Asset Accounts */}
              {assetAccounts.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-primary">Asset Accounts</h3>
                    <span className="text-xs text-muted-foreground">
                      ({assetAccounts.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {assetAccounts.map((account) => (
                      <div
                        key={account.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border"
                      >
                        <div>
                          <div className="font-medium text-sm">{account.name}</div>
                          <div className="text-xs text-muted-foreground">
                            Code: {account.code}
                          </div>
                        </div>
                        {account.description && (
                          <div className="text-xs text-muted-foreground max-w-xs truncate">
                            {account.description}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Liability Accounts */}
              {liabilityAccounts.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-warning" />
                    <h3 className="font-semibold text-warning">Liability Accounts</h3>
                    <span className="text-xs text-muted-foreground">
                      ({liabilityAccounts.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {liabilityAccounts.map((account) => (
                      <div
                        key={account.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border"
                      >
                        <div>
                          <div className="font-medium text-sm">{account.name}</div>
                          <div className="text-xs text-muted-foreground">
                            Code: {account.code}
                          </div>
                        </div>
                        {account.description && (
                          <div className="text-xs text-muted-foreground max-w-xs truncate">
                            {account.description}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Summary */}
            <div className="border-t border-border pt-6 mt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    <strong className="text-foreground">{allAccounts.length}</strong> accounts configured
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    You can add more accounts anytime from the Accounts page
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => router.push("/accounts/new")}
                  className="inline-flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Account
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
          <Button variant="outline" onClick={() => router.push("/")}>
            Skip for Now
          </Button>
          <div className="flex gap-3">
            <Button
              variant="primary"
              onClick={handleNext}
              disabled={isCompleted}
              className="inline-flex items-center gap-2"
            >
              {isCompleted ? "Completed" : "Continue to Inventory Setup"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

