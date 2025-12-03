/**
 * usePayments Hook
 * Business logic for managing payments list with React Query
 */

import { useQuery } from "@tanstack/react-query";
import { paymentService, type PaymentQueryParams, type PaymentListResponse } from "@/services/paymentService";

export interface UsePaymentsOptions {
  params?: PaymentQueryParams;
  enabled?: boolean;
}

export interface UsePaymentsReturn {
  payments: PaymentListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Custom hook for managing payments list
 * Production-ready with proper caching, error handling, and performance optimizations
 */
export function usePayments(options: UsePaymentsOptions = {}): UsePaymentsReturn {
  const { params = {}, enabled = true } = options;

  const { data: payments, isLoading, error, refetch } = useQuery({
    queryKey: ["payments", params],
    queryFn: async () => {
      return await paymentService.getPayments(params);
    },
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    placeholderData: (previousData) => previousData,
    retry: (failureCount, error: any) => {
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false;
      }
      return failureCount < 2;
    },
  });

  return {
    payments: payments || null,
    isLoading: isLoading && !payments,
    error: error as Error | null,
    refetch,
  };
}



