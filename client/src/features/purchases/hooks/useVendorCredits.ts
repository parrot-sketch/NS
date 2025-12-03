/**
 * useVendorCredits Hook
 * Business logic for managing vendor credits list with React Query
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import {
  vendorCreditService,
  type VendorCredit,
  type VendorCreditListResponse,
  type VendorCreditQueryParams,
  type VendorCreditStatus,
  type VendorCreditType,
} from "@/services/vendorCreditService";

export interface UseVendorCreditsOptions {
  params?: VendorCreditQueryParams;
  autoFetch?: boolean;
}

export interface UseVendorCreditsReturn {
  credits: VendorCredit[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useVendorCredits(options: UseVendorCreditsOptions = {}): UseVendorCreditsReturn {
  const { params = {}, autoFetch = true } = options;

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["vendor-credits", params],
    queryFn: async () => {
      const response = await vendorCreditService.getVendorCredits(params);
      return response as VendorCreditListResponse;
    },
    enabled: autoFetch,
    staleTime: 60 * 1000,
  });

  return {
    credits: data?.items || [],
    total: data?.total || 0,
    page: data?.page || params.page || 1,
    limit: data?.limit || params.limit || 20,
    totalPages: data?.totalPages || 0,
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

export type { VendorCredit, VendorCreditStatus, VendorCreditType };


