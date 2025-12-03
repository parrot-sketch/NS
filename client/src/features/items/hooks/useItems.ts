/**
 * useItems Hook
 * Business logic for managing items list with React Query
 * Handles pagination, filtering, searching, and sorting
 */

import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { itemService } from "@/services/itemService";
import type {
  Item,
  ItemQueryParams,
  ItemListResponse,
  ProductCategory,
  ProductStatus,
} from "../types/item";
import type { PaginatedResponse } from "@/types";

export interface UseItemsOptions {
  initialParams?: ItemQueryParams;
  autoFetch?: boolean;
  inventoryOnly?: boolean;
}

export interface UseItemsReturn {
  items: Item[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isLoading: boolean;
  error: Error | null;
  search: string;
  setSearch: (value: string) => void;
  category: ProductCategory | "ALL";
  setCategory: (category: ProductCategory | "ALL") => void;
  categoryId?: string;
  setCategoryId: (categoryId: string | undefined) => void;
  brandId?: string;
  setBrandId: (brandId: string | undefined) => void;
  manufacturerId?: string;
  setManufacturerId: (manufacturerId: string | undefined) => void;
  status: ProductStatus | "ALL";
  setStatus: (status: ProductStatus | "ALL") => void;
  sortBy: ItemQueryParams["sortBy"];
  setSortBy: (sortBy: ItemQueryParams["sortBy"]) => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  goToPage: (page: number) => void;
  setLimit: (limit: number) => void;
  refetch: () => void;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Custom hook for managing items list with React Query
 * Handles pagination, filtering, searching, and sorting
 */
export function useItems(options: UseItemsOptions = {}): UseItemsReturn {
  const { initialParams = {}, autoFetch = true, inventoryOnly = false } = options;

  // Filter state
  const [page, setPage] = useState(initialParams.page || 1);
  const [limit, setLimitState] = useState(initialParams.limit || 20);
  const [search, setSearch] = useState(initialParams.search || "");
  const [category, setCategory] = useState<ProductCategory | "ALL">(
    initialParams.category || "ALL"
  );
  const [categoryId, setCategoryId] = useState<string | undefined>(initialParams.categoryId);
  const [brandId, setBrandId] = useState<string | undefined>(initialParams.brandId);
  const [manufacturerId, setManufacturerId] = useState<string | undefined>(initialParams.manufacturerId);
  const [status, setStatus] = useState<ProductStatus | "ALL">(
    initialParams.status || "ALL"
  );
  const [sortBy, setSortBy] = useState<ItemQueryParams["sortBy"]>(
    initialParams.sortBy || "name"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    initialParams.sortOrder || "asc"
  );

  // Build query params
  const queryParams = useMemo<ItemQueryParams>(() => {
    const params: ItemQueryParams = {
      page,
      limit,
      ...(search && { search }),
      ...(category !== "ALL" && { category }),
      ...(categoryId && { categoryId }),
      ...(brandId && { brandId }),
      ...(manufacturerId && { manufacturerId }),
      ...(status !== "ALL" && { status }),
      ...(sortBy && { sortBy }),
      ...(sortOrder && { sortOrder }),
    };
    return params;
  }, [page, limit, search, category, categoryId, brandId, manufacturerId, status, sortBy, sortOrder]);

  // React Query hook
  const {
    data,
    isLoading,
    error,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: ["items", queryParams, inventoryOnly],
    queryFn: async () => {
      const response = inventoryOnly
        ? await itemService.getInventoryItems(queryParams)
        : await itemService.getItems(queryParams);

      // Handle both response formats
      if ("data" in response && Array.isArray(response.data)) {
        // PaginatedResponse format
        const paginated = response as PaginatedResponse<Item>;
        return {
          items: paginated.data,
          total: paginated.pagination.total,
          page: paginated.pagination.page,
          limit: paginated.pagination.limit,
          totalPages: paginated.pagination.totalPages,
        };
      } else if ("items" in response) {
        // ItemListResponse format
        const listResponse = response as ItemListResponse;
        return {
          items: listResponse.items,
          total: listResponse.total,
          page: listResponse.page,
          limit: listResponse.limit,
          totalPages: listResponse.totalPages,
        };
      }

      // Fallback
      return {
        items: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };
    },
    enabled: autoFetch,
    staleTime: 30 * 1000, // 30 seconds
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
    items: data?.items || [],
    total: data?.total || 0,
    page: data?.page || page,
    limit: data?.limit || limit,
    totalPages: data?.totalPages || 0,
    isLoading,
    error: error as Error | null,
    search,
    setSearch,
    category,
    setCategory,
    categoryId,
    setCategoryId,
    brandId,
    setBrandId,
    manufacturerId,
    setManufacturerId,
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
