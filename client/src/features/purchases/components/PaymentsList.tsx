/**
 * Payments Made List Component
 * Displays list of payments with filtering and actions
 */

"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Eye, Trash2, Wallet, CreditCard } from "lucide-react";
import { usePayments } from "../hooks/usePayments";
import { paymentService, PaymentMethod, type Payment } from "@/services/paymentService";
import ModuleHeader from "@/components/layout/ModuleHeader";
import DataTable from "@/components/data-display/DataTable";
import type { ColumnDef } from "@/components/data-display/DataTable";
import Button from "@/components/ui/Button";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const PAYMENT_METHOD_OPTIONS = [
  { value: "ALL", label: "All Methods" },
  { value: PaymentMethod.ACH, label: "ACH Payment" },
  { value: PaymentMethod.CHECK, label: "Check" },
  { value: PaymentMethod.MANUAL, label: "Manual / Offline" },
  { value: PaymentMethod.OFFLINE, label: "Offline Payment" },
];

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.ACH]: "ACH",
  [PaymentMethod.CHECK]: "Check",
  [PaymentMethod.MANUAL]: "Manual",
  [PaymentMethod.OFFLINE]: "Offline",
};

export default function PaymentsList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | "ALL">("ALL");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const { payments, isLoading, error, refetch } = usePayments({
    params: {
      page,
      limit,
      search: search || undefined,
      paymentMethod: paymentMethod !== "ALL" ? paymentMethod : undefined,
      sortBy: "paymentDate",
      sortOrder: "desc",
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await paymentService.deletePayment(id);
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["payments"] });
      const previousPayments = queryClient.getQueryData(["payments"]);

      queryClient.setQueryData(["payments"], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          items: old.items?.filter((payment: Payment) => payment.id !== id) || [],
          total: old.total - 1,
        };
      });

      return { previousPayments };
    },
    onError: (err, id, context) => {
      if (context?.previousPayments) {
        queryClient.setQueryData(["payments"], context.previousPayments);
      }
      toast.error("Failed to delete payment", {
        description: err.message || "An error occurred",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["bills"] }); // Refresh bills (status may have changed)
      toast.success("Payment deleted successfully");
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this payment? This will update the bill status.")) {
      deleteMutation.mutate(id);
    }
  };

  const columns: ColumnDef<Payment>[] = [
    {
      accessorKey: "paymentNumber",
      header: "Payment #",
      cell: (row) => (
        <span className="font-medium text-primary">{row.paymentNumber}</span>
      ),
    },
    {
      accessorKey: "bill",
      header: "Bill",
      cell: (row) => (
        <div>
          <div className="font-medium">{row.bill?.billNumber || "N/A"}</div>
          {row.bill?.supplier && (
            <div className="text-xs text-muted-foreground">
              {row.bill.supplier.displayName}
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: (row) => (
        <span className="font-medium">${row.amount.toFixed(2)}</span>
      ),
    },
    {
      accessorKey: "paymentMethod",
      header: "Method",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {PAYMENT_METHOD_LABELS[row.paymentMethod] || row.paymentMethod}
        </span>
      ),
    },
    {
      accessorKey: "paymentDate",
      header: "Payment Date",
      cell: (row) => {
        const date = new Date(row.paymentDate);
        return format(date, "MMM dd, yyyy");
      },
    },
    {
      accessorKey: "referenceNumber",
      header: "Reference",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {row.referenceNumber || "-"}
        </span>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: (row) => {
        const date = new Date(row.createdAt);
        return format(date, "MMM dd, yyyy");
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: (row) => (
        isClient ? (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/purchases/payments/${row.id}`)}
              className="h-8 w-8 p-0"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete(row.id)}
              className="h-8 w-8 p-0 text-error hover:text-error"
              disabled={deleteMutation.isPending}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ) : null
      ),
    },
  ];

  const actions = useMemo(() => [
    {
      label: "Record Payment",
      onClick: () => router.push("/purchases/payments/new"),
      variant: "primary" as const,
      icon: isClient ? Plus : undefined,
    },
  ], [router, isClient]);

  const filters = [
    {
      key: "paymentMethod",
      label: "Payment Method",
      type: "select" as const,
      options: PAYMENT_METHOD_OPTIONS,
      value: paymentMethod,
      onChange: (value: string) => setPaymentMethod(value as PaymentMethod | "ALL"),
      defaultValue: "ALL",
    },
  ];

  const stats = payments
    ? [
        {
          label: "Total Payments",
          value: payments.total.toString(),
        },
        {
          label: "This Month",
          value: payments.items.filter((p) => {
            const paymentDate = new Date(p.paymentDate);
            const now = new Date();
            return paymentDate.getMonth() === now.getMonth() && 
                   paymentDate.getFullYear() === now.getFullYear();
          }).length.toString(),
        },
        {
          label: "Total Amount",
          value: `$${payments.items.reduce((sum, p) => sum + p.amount, 0).toFixed(2)}`,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Payments Made"
        description="Track payments made to vendors for bills"
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search payments...",
        }}
        filters={filters}
        actions={actions}
        stats={stats}
      />

      {payments?.items.length === 0 && !isLoading ? (
        <div className="bg-card border border-border rounded-lg p-12">
          <div className="text-center space-y-4">
            <p className="text-lg font-medium">You haven't made any payments yet.</p>
            <p className="text-sm text-muted-foreground">
              Receipts of your bill payments will show up here.
            </p>
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="primary"
                onClick={() => router.push("/purchases/bills?status=UNPAID")}
                className="inline-flex items-center gap-2"
              >
                GO TO UNPAID BILLS
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/purchases/payments/new")}
                className="inline-flex items-center gap-2"
              >
                Record Payment
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <DataTable
          data={payments?.items || []}
          columns={columns}
          isLoading={isLoading}
          error={error}
          pagination={
            payments
              ? {
                  page,
                  pageSize: limit,
                  total: payments.total,
                  totalPages: payments.totalPages,
                  onPageChange: setPage,
                  onPageSizeChange: setLimit,
                }
              : undefined
          }
          emptyMessage="No payments found"
        />
      )}
    </div>
  );
}

