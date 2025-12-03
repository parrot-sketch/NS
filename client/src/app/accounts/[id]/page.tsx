"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAccount } from "@/features/accounts/hooks/useAccount";
import { AccountType } from "@/services/accountService";
import Button from "@/components/ui/Button";
import { Building2, TrendingUp, TrendingDown, Wallet, DollarSign } from "lucide-react";

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  [AccountType.ASSET]: "Asset",
  [AccountType.LIABILITY]: "Liability",
  [AccountType.REVENUE]: "Revenue",
  [AccountType.EXPENSE]: "Expense",
  [AccountType.EQUITY]: "Equity",
};

const ACCOUNT_TYPE_ICONS: Record<AccountType, typeof Building2> = {
  [AccountType.ASSET]: Building2,
  [AccountType.LIABILITY]: Wallet,
  [AccountType.REVENUE]: TrendingUp,
  [AccountType.EXPENSE]: TrendingDown,
  [AccountType.EQUITY]: DollarSign,
};

export default function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const accountId = id;

  const { account, isLoading, error } = useAccount({ accountId });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading account details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !account) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-error mb-4">Failed to load account details</p>
            <Button variant="outline" onClick={() => router.push("/accounts")}>
              Back to Accounts
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const TypeIcon = ACCOUNT_TYPE_ICONS[account.type];

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              {account.name}
            </h1>
            <p className="text-muted-foreground">
              Account Details
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => router.push(`/accounts/${account.id}/edit`)}>
              Edit Account
            </Button>
            <Button variant="outline" onClick={() => router.push("/accounts")}>
              Back to Accounts
            </Button>
          </div>
        </div>

        {/* Information Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <TypeIcon className="h-5 w-5 text-primary" />
              Account Information
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Account Code</p>
                <p className="font-mono font-medium text-lg">{account.code}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Account Name</p>
                <p className="font-medium text-lg">{account.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Account Type</p>
                <p className="font-medium">{ACCOUNT_TYPE_LABELS[account.type]}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    account.isActive
                      ? "bg-success/10 text-success"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {account.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold mb-4">Additional Information</h3>
            <div className="space-y-3">
              {account.parent && (
                <div>
                  <p className="text-sm text-muted-foreground">Parent Account</p>
                  <p className="font-medium">
                    {account.parent.code} - {account.parent.name}
                  </p>
                </div>
              )}
              {account.description && (
                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="text-sm">{account.description}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Created At</p>
                <p className="text-sm">
                  {new Date(account.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Last Updated</p>
                <p className="text-sm">
                  {new Date(account.updatedAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

