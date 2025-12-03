/**
 * useReceives Hook
 * Business logic for managing purchase receives list with React Query
 */

import { useQuery } from "@tanstack/react-query";
import { receiveService, type ReceiveQueryParams, type ReceiveListResponse } from "@/services/receiveService";

export interface UseReceivesOptions {
  params?: ReceiveQueryParams;
  enabled?: boolean;
}

export interface UseReceivesReturn {
  receives: ReceiveListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Custom hook for managing purchase receives list
 * Production-ready with proper caching, error handling, and performance optimizations
 */
export function useReceives(options: UseReceivesOptions = {}): UseReceivesReturn {
  const { params = {}, enabled = true } = options;

  const { data: receives, isLoading, error, refetch } = useQuery({
    queryKey: ["purchase-receives", params],
    queryFn: async () => {
      return await receiveService.getReceives(params);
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
    receives: receives || null,
    isLoading: isLoading && !receives,
    error: error as Error | null,
    refetch,
  };
}



