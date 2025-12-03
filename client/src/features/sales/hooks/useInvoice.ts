/**
 * useInvoice Hook
 * Business logic for managing a single invoice with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invoiceService, type Invoice, type UpdateInvoiceData, type InvoiceStatus } from "@/services/invoiceService";

export interface UseInvoiceOptions {
  id: string;
  autoFetch?: boolean;
}

export interface UseInvoiceReturn {
  invoice: Invoice | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  updateInvoice: (data: Partial<UpdateInvoiceData>) => Promise<void>;
  updateStatus: (status: InvoiceStatus) => Promise<void>;
  deleteInvoice: () => Promise<void>;
  isUpdating: boolean;
  isDeleting: boolean;
}

export function useInvoice(options: UseInvoiceOptions): UseInvoiceReturn {
  const { id, autoFetch = true } = options;
  const queryClient = useQueryClient();

  const { data: invoice, isLoading, error, refetch } = useQuery({
    queryKey: ["invoices", id],
    queryFn: async () => {
      if (!id) return null;
      return await invoiceService.getInvoiceById(id);
    },
    enabled: autoFetch && !!id,
    staleTime: 5 * 60 * 1000,
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<UpdateInvoiceData>) => invoiceService.updateInvoice(id, data),
    onSuccess: (invoice) => {
      if (invoice && invoice.id) {
        queryClient.setQueryData(["invoices", id], invoice);
        queryClient.invalidateQueries({ queryKey: ["invoices"] });
      }
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: InvoiceStatus) => invoiceService.updateInvoiceStatus(id, status),
    onSuccess: (invoice) => {
      if (invoice && invoice.id) {
        queryClient.setQueryData(["invoices", id], invoice);
        queryClient.invalidateQueries({ queryKey: ["invoices"] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => invoiceService.deleteInvoice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
    },
  });

  return {
    invoice: invoice || null,
    isLoading,
    error: error as Error | null,
    refetch,
    updateInvoice: async (data: Partial<UpdateInvoiceData>) => {
      await updateMutation.mutateAsync(data);
    },
    updateStatus: async (status: InvoiceStatus) => {
      await updateStatusMutation.mutateAsync(status);
    },
    deleteInvoice: async () => {
      await deleteMutation.mutateAsync();
    },
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}



