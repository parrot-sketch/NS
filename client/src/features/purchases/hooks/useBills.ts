/**
 * useBills Hook
 * Business logic for managing bills list with React Query
 */

import { useQuery } from "@tanstack/react-query";
import { billService, type BillQueryParams, type BillListResponse } from "@/services/billService";

export interface UseBillsOptions {
  params?: BillQueryParams;
  enabled?: boolean;
}

export interface UseBillsReturn {
  bills: BillListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Custom hook for managing bills list
 * Production-ready with proper caching, error handling, and performance optimizations
 */
export function useBills(options: UseBillsOptions = {}): UseBillsReturn {
  const { params = {}, enabled = true } = options;

  const { data: bills, isLoading, error, refetch, isFetching, isRefetching } = useQuery({
    queryKey: ["bills", params],
    queryFn: async () => {
      return await billService.getBills(params);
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
    bills: bills || null,
    isLoading: isLoading && !bills, // Only show loading on initial load
    error: error as Error | null,
    refetch,
  };
}



