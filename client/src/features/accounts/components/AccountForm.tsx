/**
 * Account Form Component
 * Form for creating and editing accounts
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { accountService, AccountType, type CreateAccountData, type UpdateAccountData, type Account } from "@/services/accountService";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { toast } from "sonner";

export interface AccountFormProps {
  accountId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const ACCOUNT_TYPES = [
  { 
    value: AccountType.ASSET, 
    label: "Asset",
    description: "Things you own (inventory, cash, equipment). Increases when you receive inventory."
  },
  { 
    value: AccountType.LIABILITY, 
    label: "Liability",
    description: "Money you owe (bills, loans). Increases when you receive bills from vendors."
  },
  { 
    value: AccountType.REVENUE, 
    label: "Revenue",
    description: "Money you earn (sales, services, insurance payments). Increases when you sell products."
  },
  { 
    value: AccountType.EXPENSE, 
    label: "Expense",
    description: "Money you spend (purchases, operating costs). Increases when you buy inventory."
  },
  { 
    value: AccountType.EQUITY, 
    label: "Equity",
    description: "Owner's stake in the business. Rarely used in day-to-day inventory operations."
  },
];

export default function AccountForm({ accountId, onSuccess, onCancel }: AccountFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    code: string;
    name: string;
    type: AccountType;
    parentId: string;
    description: string;
    isActive: boolean;
  }>({
    code: "",
    name: "",
    type: AccountType.ASSET,
    parentId: "",
    description: "",
    isActive: true,
  });

  // Fetch all accounts for parent selection
  const { data: accountsResponse } = useQuery({
    queryKey: ["accounts", "all"],
    queryFn: async () => {
      return await accountService.getAccounts({ limit: 1000 });
    },
    staleTime: 5 * 60 * 1000,
  });

  const parentAccounts = (accountsResponse?.items || []).filter(
    (account) => account.id !== accountId && account.type === formData.type
  );

  // Load account data if editing
  const { data: account, isLoading: isLoadingAccount } = useQuery({
    queryKey: ["account", accountId],
    queryFn: async () => {
      if (!accountId) return null;
      return await accountService.getAccountById(accountId);
    },
    enabled: !!accountId,
    staleTime: 5 * 60 * 1000,
  });

  // Update form when account loads
  useEffect(() => {
    if (account) {
      setFormData({
        code: account.code,
        name: account.name,
        type: account.type,
        parentId: account.parentId || "",
        description: account.description || "",
        isActive: account.isActive,
      });
    }
  }, [account]);

  // Validation
  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.code.trim()) {
      newErrors.code = "Account code is required";
    } else if (!/^\d{4}$/.test(formData.code.trim())) {
      newErrors.code = "Account code must be 4 digits (e.g., 1000, 4000)";
    }

    if (!formData.name.trim()) {
      newErrors.name = "Account name is required";
    }

    if (!formData.type) {
      newErrors.type = "Account type is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: CreateAccountData) => {
      return await accountService.createAccount(data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["accounts", "by-type"] });
      toast.success("Account created successfully");

      if (onSuccess) {
        onSuccess();
      } else if (returnTo) {
        router.push(returnTo);
      } else {
        router.push(`/accounts/${data.id}`);
      }
    },
    onError: (error: any) => {
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to create account";
      setErrors({ submit: errorMessage });
      toast.error("Failed to create account", {
        description: errorMessage,
      });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: UpdateAccountData) => {
      if (!accountId) throw new Error("Account ID is required");
      return await accountService.updateAccount(accountId, data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["account", accountId] });
      queryClient.invalidateQueries({ queryKey: ["accounts", "by-type"] });
      toast.success("Account updated successfully");

      if (onSuccess) {
        onSuccess();
      } else {
        router.push(`/accounts/${data.id}`);
      }
    },
    onError: (error: any) => {
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to update account";
      setErrors({ submit: errorMessage });
      toast.error("Failed to update account", {
        description: errorMessage,
      });
    },
  });

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!validate()) {
        return;
      }

      const accountData: CreateAccountData | UpdateAccountData = {
        code: formData.code.trim(),
        name: formData.name.trim(),
        type: formData.type,
        parentId: formData.parentId.trim() || undefined,
        description: formData.description.trim() || undefined,
        isActive: formData.isActive,
      };

      if (accountId) {
        updateMutation.mutate(accountData);
      } else {
        createMutation.mutate(accountData as CreateAccountData);
      }
    },
    [formData, validate, accountId, createMutation, updateMutation]
  );

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingAccount;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-foreground mb-2">
            {accountId ? "Edit Account" : "Create Account"}
          </h1>
          <p className="text-muted-foreground">
            {accountId ? "Update account information" : "Add a new account to your Chart of Accounts"}
          </p>
        </div>
        {returnTo && (
          <Button variant="outline" onClick={() => router.push(returnTo)}>
            Back to Setup
          </Button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <FormSection title="Basic Information" description="Account identification details">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField 
              label="Account Code" 
              htmlFor="code" 
              required
              hint="4-digit code following standard numbering: 1000-1999 (Assets), 2000-2999 (Liabilities), 4000-4999 (Revenue), 5000-5999 (Expenses)"
            >
              <input
                type="text"
                id="code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="e.g., 1210, 4300"
                disabled={isSubmitting || isLoading}
                required
                maxLength={4}
                title="Use 4-digit codes: 1000-1999 (Assets), 2000-2999 (Liabilities), 4000-4999 (Revenue), 5000-5999 (Expenses)"
              />
              {errors.code && (
                <p className="text-xs text-error mt-1">{errors.code}</p>
              )}
              <div className="mt-1 space-y-1">
                <p className="text-xs text-muted-foreground">
                  <strong>Medical Facility Examples:</strong>
                </p>
                <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5 ml-2">
                  <li><code className="text-primary">1210</code> - Inventory Asset - Medications</li>
                  <li><code className="text-primary">1220</code> - Inventory Asset - Medical Supplies</li>
                  <li><code className="text-primary">4300</code> - Insurance Reimbursements</li>
                </ul>
              </div>
            </FormField>

            <FormField 
              label="Account Name" 
              htmlFor="name" 
              required
              hint="Use clear, descriptive names. Include context like 'Medical Supplies' or 'Medications' for better organization."
            >
              <input
                type="text"
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="e.g., Inventory Asset - Medications, Insurance Reimbursements"
                disabled={isSubmitting || isLoading}
                required
                title="Use descriptive names that clearly indicate the account's purpose in your medical facility"
              />
              {errors.name && (
                <p className="text-xs text-error mt-1">{errors.name}</p>
              )}
              <div className="mt-1">
                <p className="text-xs text-muted-foreground">
                  <strong>Good examples:</strong> "Inventory Asset - Medications", "Sales Revenue - Medical Supplies"
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  <strong>Avoid:</strong> "Account 1", "Revenue", "Stuff"
                </p>
              </div>
            </FormField>

            <FormField 
              label="Account Type" 
              htmlFor="type" 
              required
              hint="Select the category that best describes this account's role in your financial tracking."
            >
              <select
                id="type"
                value={formData.type}
                onChange={(e) => {
                  setFormData({ ...formData, type: e.target.value as AccountType, parentId: "" });
                }}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                disabled={isSubmitting || isLoading || !!accountId}
                required
                title={ACCOUNT_TYPES.find(t => t.value === formData.type)?.description}
              >
                {ACCOUNT_TYPES.map((type) => (
                  <option key={type.value} value={type.value} title={type.description}>
                    {type.label} - {type.description}
                  </option>
                ))}
              </select>
              {errors.type && (
                <p className="text-xs text-error mt-1">{errors.type}</p>
              )}
              <div className="mt-2 p-3 bg-muted/30 border border-border rounded-lg">
                <p className="text-xs font-medium text-foreground mb-1">
                  {ACCOUNT_TYPES.find(t => t.value === formData.type)?.label} Account
                </p>
                <p className="text-xs text-muted-foreground">
                  {ACCOUNT_TYPES.find(t => t.value === formData.type)?.description}
                </p>
                {formData.type === AccountType.ASSET && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    <strong>Medical Facility Use:</strong> Track inventory value, cash, equipment, and money owed to you.
                  </div>
                )}
                {formData.type === AccountType.REVENUE && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    <strong>Medical Facility Use:</strong> Track sales revenue, service revenue, and insurance reimbursements.
                  </div>
                )}
                {formData.type === AccountType.EXPENSE && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    <strong>Medical Facility Use:</strong> Track purchase costs, operating expenses, and internal supply usage.
                  </div>
                )}
              </div>
            </FormField>

            <FormField 
              label="Parent Account" 
              htmlFor="parentId"
              hint="Optional: Group related accounts under a parent for better organization. Example: 'Inventory Asset - Medications' under 'Inventory Asset'."
            >
              <select
                id="parentId"
                value={formData.parentId}
                onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                disabled={isSubmitting || isLoading || parentAccounts.length === 0}
                title="Optional: Select a parent account to create a hierarchy. Helps organize related accounts."
              >
                <option value="">None (Top-level account)</option>
                {parentAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.code} - {account.name}
                  </option>
                ))}
              </select>
              {parentAccounts.length === 0 && formData.type && (
                <p className="text-xs text-muted-foreground mt-1">
                  No parent accounts available for this type. This will be a top-level account.
                </p>
              )}
              {parentAccounts.length > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  <strong>Example:</strong> Create "Inventory Asset - Medications" (1210) under "Inventory Asset" (1200)
                </p>
              )}
            </FormField>
          </div>
        </FormSection>

        {/* Additional Information */}
        <FormSection title="Additional Information">
          <div className="grid grid-cols-1 gap-6">
            <FormField 
              label="Description" 
              htmlFor="description"
              hint="Optional: Add notes about when and how this account is used in your medical facility."
            >
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="e.g., Tracks medication inventory value. Used when receiving medications from suppliers."
                disabled={isSubmitting || isLoading}
                title="Optional: Describe how this account is used in your medical facility operations"
              />
            </FormField>

            <FormField 
              label="Status" 
              htmlFor="isActive"
              hint="Active accounts appear in product forms and dropdowns. Inactive accounts are hidden but remain for historical data."
            >
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-border text-primary focus:ring-primary"
                    disabled={isSubmitting || isLoading}
                    title="Active accounts can be assigned to products. Inactive accounts are hidden from selection."
                  />
                  <span className="text-sm font-medium">Active</span>
                </label>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                <strong>Tip:</strong> Keep accounts active unless you're archiving them. Inactive accounts won't appear when linking to products.
              </p>
            </FormField>
          </div>
        </FormSection>

        {/* Error Message */}
        {errors.submit && (
          <div className="bg-error/10 border border-error rounded-lg p-4">
            <p className="text-sm text-error">{errors.submit}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-border">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (onCancel) {
                onCancel();
              } else if (returnTo) {
                router.push(returnTo);
              } else {
                router.push("/accounts");
              }
            }}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <div className="flex gap-3">
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || isLoading}
              className="inline-flex items-center gap-2"
            >
              {isSubmitting ? (accountId ? "Updating..." : "Creating...") : accountId ? "Update Account" : "Create Account"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

