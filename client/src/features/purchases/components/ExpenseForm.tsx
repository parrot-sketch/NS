"use client";

/**
 * ExpenseForm
 * Lightweight form for creating/editing expenses
 */

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
  expenseService,
  type Expense,
  type CreateExpenseData,
  type UpdateExpenseData,
  ExpenseCategory,
  ExpenseStatus,
} from "@/services/expenseService";
import { useLocations, useDefaultLocation } from "@/features/locations/hooks/useLocations";
import { supplierService } from "@/services/supplierService";
import { billService, type BillStatus } from "@/services/billService";
import { accountService, AccountType, type Account } from "@/services/accountService";

export interface ExpenseFormProps {
  expenseId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const STATUS_OPTIONS: Array<{ value: ExpenseStatus; label: string }> = [
  { value: ExpenseStatus.DRAFT, label: "Draft" },
  { value: ExpenseStatus.PENDING, label: "Pending" },
  { value: ExpenseStatus.APPROVED, label: "Approved" },
  { value: ExpenseStatus.REJECTED, label: "Rejected" },
  { value: ExpenseStatus.PAID, label: "Paid" },
  { value: ExpenseStatus.CANCELLED, label: "Cancelled" },
];

const CATEGORY_OPTIONS: Array<{ value: ExpenseCategory; label: string }> = [
  { value: ExpenseCategory.OPERATING, label: "Operating" },
  { value: ExpenseCategory.MEDICAL_SUPPLIES, label: "Medical Supplies" },
  { value: ExpenseCategory.UTILITIES, label: "Utilities" },
  { value: ExpenseCategory.RENT, label: "Rent" },
  { value: ExpenseCategory.SALARIES, label: "Salaries & Wages" },
  { value: ExpenseCategory.MAINTENANCE, label: "Maintenance & Repairs" },
  { value: ExpenseCategory.TRANSPORTATION, label: "Transportation & Travel" },
  { value: ExpenseCategory.MARKETING, label: "Marketing & Advertising" },
  { value: ExpenseCategory.INSURANCE, label: "Insurance" },
  { value: ExpenseCategory.TAXES, label: "Taxes & Fees" },
  { value: ExpenseCategory.PROFESSIONAL_SERVICES, label: "Professional Services" },
  { value: ExpenseCategory.OTHER, label: "Other" },
];

export default function ExpenseForm({ expenseId, onSuccess, onCancel }: ExpenseFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = searchParams.get("returnTo");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<{
    accountId: string;
    category: ExpenseCategory | "";
    amount: string;
    expenseDate: string;
    locationId: string;
    vendorId: string;
    billId: string;
    description: string;
    status: ExpenseStatus;
    notes: string;
    hasApproval: boolean;
  }>({
    accountId: "",
    category: "",
    amount: "",
    expenseDate: new Date().toISOString().split("T")[0],
    locationId: "",
    vendorId: "",
    billId: "",
    description: "",
    status: ExpenseStatus.PENDING,
    notes: "",
    hasApproval: false,
  });

  // Locations
  const { locations, isLoading: isLoadingLocations } = useLocations({
    autoFetch: true,
    initialParams: { limit: 100 },
  });
  const { data: defaultLocation } = useDefaultLocation();

  // Suppliers
  const { data: suppliersResponse, isLoading: isLoadingSuppliers } = useQuery({
    queryKey: ["suppliers", "for-expenses"],
    queryFn: () => supplierService.getSuppliers({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  const suppliers = useMemo(() => {
    if (!suppliersResponse) return [];
    if ("items" in suppliersResponse && Array.isArray(suppliersResponse.items)) {
      return suppliersResponse.items;
    }
    if (Array.isArray(suppliersResponse)) return suppliersResponse;
    return [];
  }, [suppliersResponse]);

  // Expense accounts only
  const { data: expenseAccounts = [], isLoading: isLoadingAccounts } = useQuery({
    queryKey: ["accounts", "expense"],
    queryFn: () => accountService.getAccountsByType(AccountType.EXPENSE),
    staleTime: 5 * 60 * 1000,
  });

  // Bills (optional link)
  const { data: billsResponse, isLoading: isLoadingBills } = useQuery({
    queryKey: ["bills", "for-expenses", formData.vendorId],
    queryFn: async () => {
      if (!formData.vendorId) return null;
      const result = await billService.getBills({
        supplierId: formData.vendorId,
        status: "UNPAID" as BillStatus,
        limit: 100,
      });
      return result;
    },
    enabled: !!formData.vendorId,
    staleTime: 2 * 60 * 1000,
  });

  const bills = useMemo(() => {
    if (!billsResponse) return [];
    if ("bills" in billsResponse && Array.isArray(billsResponse.bills)) {
      return billsResponse.bills;
    }
    return [];
  }, [billsResponse]);

  // Load existing expense for editing
  const { data: expense, isLoading: isLoadingExpense } = useQuery({
    queryKey: ["expense", expenseId],
    queryFn: async () => {
      if (!expenseId) return null;
      return await expenseService.getExpenseById(expenseId);
    },
    enabled: !!expenseId,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    // Default location if available
    if (!expenseId && defaultLocation && !formData.locationId) {
      setFormData((prev) => ({ ...prev, locationId: defaultLocation.id }));
    }
  }, [defaultLocation, expenseId, formData.locationId]);

  useEffect(() => {
    if (expense) {
      setFormData({
        accountId: expense.accountId,
        category: expense.category,
        amount: expense.amount.toFixed(2),
        expenseDate: expense.expenseDate.split("T")[0],
        locationId: expense.locationId || "",
        vendorId: expense.vendorId || "",
        billId: expense.billId || "",
        description: expense.description || "",
        status: expense.status,
        notes: expense.notes || "",
        hasApproval: !!expense.approvedById,
      });
    }
  }, [expense]);

  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.accountId) newErrors.accountId = "Account is required";
    if (!formData.category) newErrors.category = "Category is required";

    const amountValue = parseFloat(formData.amount || "0");
    if (!formData.amount || isNaN(amountValue) || amountValue <= 0) {
      newErrors.amount = "Amount must be greater than zero";
    }

    if (!formData.expenseDate) newErrors.expenseDate = "Date is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const createMutation = useMutation({
    mutationFn: async (data: CreateExpenseData) => {
      return await expenseService.createExpense(data);
    },
    onSuccess: (created: Expense) => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      if (onSuccess) onSuccess();
      else router.push(returnTo || "/purchases/expenses");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (input: { id: string; data: UpdateExpenseData }) => {
      return await expenseService.updateExpense(input.id, input.data);
    },
    onSuccess: (updated: Expense) => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["expense", updated.id] });
      if (onSuccess) onSuccess();
      else router.push(returnTo || "/purchases/expenses");
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleChange = (field: keyof typeof formData, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    if (errors[field]) {
      setErrors((prev) => {
        const clone = { ...prev };
        delete clone[field];
        return clone;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const amountValue = parseFloat(formData.amount || "0");

    const payload: CreateExpenseData | UpdateExpenseData = {
      accountId: formData.accountId,
      category: formData.category as ExpenseCategory,
      amount: amountValue,
      expenseDate: formData.expenseDate,
      locationId: formData.locationId || undefined,
      vendorId: formData.vendorId || undefined,
      billId: formData.billId || undefined,
      description: formData.description || undefined,
      status: formData.status,
      notes: formData.notes || undefined,
      hasApproval: formData.hasApproval,
    };

    if (expenseId) {
      updateMutation.mutate({ id: expenseId, data: payload });
    } else {
      createMutation.mutate(payload as CreateExpenseData);
    }
  };

  const isLoading =
    isLoadingLocations || isLoadingSuppliers || isLoadingAccounts || isLoadingBills || isLoadingExpense;

  if (isLoading && !expenseId) {
    return <div className="p-4 text-sm text-muted-foreground">Loading expense form…</div>;
  }

  const getAccountLabel = (account: Account) => `${account.code} - ${account.name}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <FormSection title="Expense Details" required>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField label="Account" required error={errors.accountId}>
            <select
              value={formData.accountId}
              onChange={(e) => handleChange("accountId", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting || isLoadingAccounts}
            >
              <option value="">
                {isLoadingAccounts ? "Loading accounts..." : "Select an expense account"}
              </option>
              {expenseAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {getAccountLabel(account)}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Category" required error={errors.category}>
            <select
              value={formData.category}
              onChange={(e) => handleChange("category", e.target.value as ExpenseCategory)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
            >
              <option value="">Select a category</option>
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Amount" required error={errors.amount}>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formData.amount}
              onChange={(e) => handleChange("amount", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Expense Date" required error={errors.expenseDate}>
            <input
              type="date"
              value={formData.expenseDate}
              onChange={(e) => handleChange("expenseDate", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Context">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <FormField label="Location">
            <select
              value={formData.locationId}
              onChange={(e) => handleChange("locationId", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting || isLoadingLocations}
            >
              <option value="">
                {isLoadingLocations ? "Loading locations..." : "No specific location"}
              </option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name} ({location.code})
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Vendor">
            <select
              value={formData.vendorId}
              onChange={(e) => handleChange("vendorId", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting || isLoadingSuppliers}
            >
              <option value="">
                {isLoadingSuppliers ? "Loading vendors..." : "No specific vendor"}
              </option>
              {suppliers.map((vendor: any) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.displayName || vendor.companyName || vendor.contactName}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Linked Bill">
            <select
              value={formData.billId}
              onChange={(e) => handleChange("billId", e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting || isLoadingBills || !formData.vendorId}
            >
              <option value="">
                {!formData.vendorId
                  ? "Select a vendor first"
                  : isLoadingBills
                  ? "Loading bills..."
                  : "No linked bill"}
              </option>
              {bills.map((bill: any) => (
                <option key={bill.id} value={bill.id}>
                  {bill.billNumber} — ${bill.totalAmount.toFixed(2)}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Additional Details">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField label="Description">
            <textarea
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Short description of this expense..."
              disabled={isSubmitting}
            />
          </FormField>

          <FormField label="Notes">
            <textarea
              value={formData.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Internal notes, approvals, or context..."
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">
          <FormField label="Status">
            <select
              value={formData.status}
              onChange={(e) => handleChange("status", e.target.value as ExpenseStatus)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              disabled={isSubmitting}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Has Approval">
            <div className="flex items-center gap-2">
              <input
                id="hasApproval"
                type="checkbox"
                checked={formData.hasApproval}
                onChange={(e) => handleChange("hasApproval", e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
                disabled={isSubmitting}
              />
              <label htmlFor="hasApproval" className="text-sm text-muted-foreground">
                This expense has been reviewed/approved
              </label>
            </div>
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Actions">
        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (onCancel) onCancel();
              else router.back();
            }}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className={cn(isSubmitting && "opacity-80")}
          >
            {expenseId ? "Save Changes" : "Create Expense"}
          </Button>
        </div>
      </FormSection>
    </form>
  );
}


