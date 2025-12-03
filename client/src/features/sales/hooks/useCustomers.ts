/**
 * useCustomers Hook
 * Business logic for managing customers list with React Query
 */

import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { customerService, type Customer, type CustomerQueryParams } from "@/services/customerService";

export interface UseCustomersOptions {
  initialParams?: CustomerQueryParams;
  autoFetch?: boolean;
}

export interface UseCustomersReturn {
  customers: Customer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isLoading: boolean;
  error: Error | null;
  search: string;
  setSearch: (value: string) => void;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED" | "ALL";
  setStatus: (status: "ACTIVE" | "INACTIVE" | "SUSPENDED" | "ALL") => void;
  sortBy: CustomerQueryParams["sortBy"];
  setSortBy: (sortBy: CustomerQueryParams["sortBy"]) => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  goToPage: (page: number) => void;
  setLimit: (limit: number) => void;
  refetch: () => void;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export function useCustomers(options: UseCustomersOptions = {}): UseCustomersReturn {
  const { initialParams = {}, autoFetch = true } = options;

  const [page, setPage] = useState(initialParams.page || 1);
  const [limit, setLimitState] = useState(initialParams.limit || 20);
  const [search, setSearch] = useState(initialParams.search || "");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE" | "SUSPENDED" | "ALL">(
    initialParams.status || "ALL"
  );
  const [sortBy, setSortBy] = useState<CustomerQueryParams["sortBy"]>(
    initialParams.sortBy || "createdAt"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    initialParams.sortOrder || "desc"
  );

  const queryParams = useMemo<CustomerQueryParams>(() => {
    const params: CustomerQueryParams = {
      page,
      limit,
      ...(search && { search }),
      ...(status !== "ALL" && { status }),
      ...(sortBy && { sortBy }),
      ...(sortOrder && { sortOrder }),
    };
    return params;
  }, [page, limit, search, status, sortBy, sortOrder]);

  const {
    data,
    isLoading,
    error,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: ["customers", queryParams],
    queryFn: async () => {
      return await customerService.getCustomers(queryParams);
    },
    enabled: autoFetch,
    staleTime: 30 * 1000,
    placeholderData: (previousData) => previousData,
  });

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
    customers: data?.items || [],
    total: data?.total || 0,
    page: data?.page || page,
    limit: data?.limit || limit,
    totalPages: data?.totalPages || 0,
    isLoading,
    error: error as Error | null,
    search,
    setSearch,
    status,
    setStatus,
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



