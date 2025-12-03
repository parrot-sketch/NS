/**
 * useAccounts Hook
 * Business logic for managing accounts list with React Query
 * Handles pagination, filtering, searching, and sorting
 */

import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { accountService, type Account, type AccountQueryParams, AccountType } from "@/services/accountService";
import type { PaginatedResponse } from "@/types";

export interface UseAccountsOptions {
  initialParams?: AccountQueryParams;
  autoFetch?: boolean;
}

export interface UseAccountsReturn {
  accounts: Account[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isLoading: boolean;
  error: Error | null;
  search: string;
  setSearch: (value: string) => void;
  type: AccountType | "ALL";
  setType: (type: AccountType | "ALL") => void;
  isActive: boolean | "ALL";
  setIsActive: (isActive: boolean | "ALL") => void;
  sortBy: string;
  setSortBy: (sortBy: string) => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  goToPage: (page: number) => void;
  setLimit: (limit: number) => void;
  refetch: () => void;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Custom hook for managing accounts list with React Query
 */
export function useAccounts(options: UseAccountsOptions = {}): UseAccountsReturn {
  const { initialParams = {}, autoFetch = true } = options;

  // Filter state
  const [page, setPage] = useState(initialParams.page || 1);
  const [limit, setLimitState] = useState(initialParams.limit || 20);
  const [search, setSearch] = useState(initialParams.search || "");
  const [type, setType] = useState<AccountType | "ALL">(
    initialParams.type || "ALL"
  );
  const [isActive, setIsActive] = useState<boolean | "ALL">(
    initialParams.isActive ?? "ALL"
  );
  const [sortBy, setSortBy] = useState(initialParams.sortBy || "code");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    initialParams.sortOrder || "asc"
  );

  // Build query params
  const queryParams = useMemo<AccountQueryParams>(() => {
    const params: AccountQueryParams = {
      page,
      limit,
      ...(search && { search }),
      ...(type !== "ALL" && { type }),
      ...(isActive !== "ALL" && { isActive }),
      ...(sortBy && { sortBy }),
      ...(sortOrder && { sortOrder }),
    };
    return params;
  }, [page, limit, search, type, isActive, sortBy, sortOrder]);

  // React Query hook
  const {
    data,
    isLoading,
    error,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: ["accounts", queryParams],
    queryFn: async () => {
      return await accountService.getAccounts(queryParams);
    },
    enabled: autoFetch,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    placeholderData: (previousData) => previousData,
  });

  // Pagination helpers
  const goToPage = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const setLimit = useCallback((newLimit: number) => {
    setLimitState(newLimit);
    setPage(1);
  }, []);

  const hasNextPage = (data?.totalPages || 0) > page;
  const hasPreviousPage = page > 1;

  return {
    accounts: data?.items || [],
    total: data?.total || 0,
    page: data?.page || page,
    limit: data?.limit || limit,
    totalPages: data?.totalPages || 0,
    isLoading,
    error: error as Error | null,
    search,
    setSearch,
    type,
    setType,
    isActive,
    setIsActive,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    goToPage,
    setLimit,
    refetch: () => {
      refetchQuery();
    },
    hasNextPage,
    hasPreviousPage,
  };
}



