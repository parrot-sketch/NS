/**
 * useSalesOrders Hook
 * Business logic for managing sales orders list with React Query
 */

import { useQuery } from "@tanstack/react-query";
import { salesOrderService, type SalesOrderQueryParams, type SalesOrderListResponse } from "@/services/salesOrderService";

export interface UseSalesOrdersOptions {
  params?: SalesOrderQueryParams;
  enabled?: boolean;
}

export interface UseSalesOrdersReturn {
  salesOrders: SalesOrderListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useSalesOrders(options: UseSalesOrdersOptions = {}): UseSalesOrdersReturn {
  const { params = {}, enabled = true } = options;

  const { data: salesOrders, isLoading, error, refetch } = useQuery({
    queryKey: ["sales-orders", params],
    queryFn: async () => {
      return await salesOrderService.getSalesOrders(params);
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
    salesOrders: salesOrders || null,
    isLoading: isLoading && !salesOrders,
    error: error as Error | null,
    refetch,
  };
}



