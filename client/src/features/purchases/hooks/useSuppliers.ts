/**
 * useSuppliers Hook
 * Business logic for managing suppliers/vendors list with React Query
 * Handles pagination, filtering, searching, and sorting
 */

import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supplierService, type Supplier, type SupplierQueryParams } from "@/services/supplierService";

export interface UseSuppliersOptions {
  initialParams?: SupplierQueryParams;
  autoFetch?: boolean;
}

export interface UseSuppliersReturn {
  suppliers: Supplier[];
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
  sortBy: SupplierQueryParams["sortBy"];
  setSortBy: (sortBy: SupplierQueryParams["sortBy"]) => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  goToPage: (page: number) => void;
  setLimit: (limit: number) => void;
  refetch: () => void;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Custom hook for managing suppliers list with React Query
 * Handles pagination, filtering, searching, and sorting
 */
export function useSuppliers(options: UseSuppliersOptions = {}): UseSuppliersReturn {
  const { initialParams = {}, autoFetch = true } = options;

  // Filter state
  const [page, setPage] = useState(initialParams.page || 1);
  const [limit, setLimitState] = useState(initialParams.limit || 20);
  const [search, setSearch] = useState(initialParams.search || "");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE" | "SUSPENDED" | "ALL">(
    initialParams.status || "ALL"
  );
  const [sortBy, setSortBy] = useState<SupplierQueryParams["sortBy"]>(
    initialParams.sortBy || "createdAt"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    initialParams.sortOrder || "desc"
  );

  // Build query params
  const queryParams = useMemo<SupplierQueryParams>(() => {
    const params: SupplierQueryParams = {
      page,
      limit,
      ...(search && { search }),
      ...(status !== "ALL" && { status }),
      ...(sortBy && { sortBy }),
      ...(sortOrder && { sortOrder }),
    };
    return params;
  }, [page, limit, search, status, sortBy, sortOrder]);

  // React Query hook
  const {
    data,
    isLoading,
    error,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: ["suppliers", queryParams],
    queryFn: async () => {
      return await supplierService.getSuppliers(queryParams);
    },
    enabled: autoFetch,
    staleTime: 30 * 1000, // 30 seconds
    placeholderData: (previousData) => previousData, // Keep previous data while fetching new
  });

  // Pagination helpers
  const goToPage = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const setLimit = useCallback((newLimit: number) => {
    setLimitState(newLimit);
    setPage(1); // Reset to first page when changing limit
  }, []);

  const hasNextPage = (data?.totalPages || 0) > page;
  const hasPreviousPage = page > 1;

  return {
    suppliers: data?.items || [],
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




