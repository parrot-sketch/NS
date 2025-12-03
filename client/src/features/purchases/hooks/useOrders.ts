/**
 * useOrders Hook
 * Business logic for managing purchase orders list with React Query
 */

import { useQuery } from "@tanstack/react-query";
import { orderService, type OrderQueryParams, type OrderListResponse } from "@/services/orderService";

export interface UseOrdersOptions {
  params?: OrderQueryParams;
  enabled?: boolean;
}

export interface UseOrdersReturn {
  orders: OrderListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Custom hook for managing purchase orders list
 * Production-ready with proper caching, error handling, and performance optimizations
 */
export function useOrders(options: UseOrdersOptions = {}): UseOrdersReturn {
  const { params = {}, enabled = true } = options;

  const { data: orders, isLoading, error, refetch, isFetching, isRefetching } = useQuery({
    queryKey: ["orders", params],
    queryFn: async () => {
      return await orderService.getOrders(params);
    },
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes - data stays fresh
    gcTime: 5 * 60 * 1000, // 5 minutes - cache time
    // Keep previous data while fetching new data (smooth pagination)
    placeholderData: (previousData) => previousData,
    // Refetch in background when stale
    refetchInterval: (query) => {
      // Only refetch if query is stale and window is focused
      if (query.state.dataUpdatedAt) {
        const timeSinceUpdate = Date.now() - query.state.dataUpdatedAt;
        const staleTime = 2 * 60 * 1000;
        if (timeSinceUpdate > staleTime && document.hasFocus()) {
          return 30 * 1000; // Refetch every 30 seconds if stale
        }
      }
      return false;
    },
    // Retry configuration
    retry: (failureCount, error: any) => {
      // Don't retry on 4xx errors
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false;
      }
      return failureCount < 2;
    },
  });

  return {
    orders: orders || null,
    isLoading: isLoading && !orders, // Only show loading on initial load
    error: error as Error | null,
    refetch,
  };
}

