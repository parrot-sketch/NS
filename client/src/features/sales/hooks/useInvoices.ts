/**
 * useInvoices Hook
 * Business logic for managing invoices list with React Query
 */

import { useQuery } from "@tanstack/react-query";
import { invoiceService, type InvoiceQueryParams, type InvoiceListResponse } from "@/services/invoiceService";

export interface UseInvoicesOptions {
  params?: InvoiceQueryParams;
  enabled?: boolean;
}

export interface UseInvoicesReturn {
  invoices: InvoiceListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useInvoices(options: UseInvoicesOptions = {}): UseInvoicesReturn {
  const { params = {}, enabled = true } = options;

  const { data: invoices, isLoading, error, refetch } = useQuery({
    queryKey: ["invoices", params],
    queryFn: async () => {
      return await invoiceService.getInvoices(params);
    },
    enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    placeholderData: (previousData) => previousData,
    retry: (failureCount, error: any) => {
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false;
      }
      return failureCount < 2;
    },
  });

  return {
    invoices: invoices || null,
    isLoading: isLoading && !invoices,
    error: error as Error | null,
    refetch,
  };
}



