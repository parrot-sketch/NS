/**
 * useItemGroups Hook
 * Business logic for managing item groups list
 * Separation of concerns: Handles state, pagination, filtering, searching
 */

import { useState, useEffect, useCallback } from "react";
import { itemGroupService } from "../services/itemGroupService";
import type {
  ItemGroup,
  ItemGroupQueryParams,
  ItemGroupListResponse,
} from "../types/itemGroup";
import type { ProductCategory } from "@/features/items/types/item";

export interface UseItemGroupsOptions {
  initialParams?: ItemGroupQueryParams;
  autoFetch?: boolean;
}

export interface UseItemGroupsReturn {
  itemGroups: ItemGroup[];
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
  sortBy: ItemGroupQueryParams["sortBy"];
  setSortBy: (sortBy: ItemGroupQueryParams["sortBy"]) => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  goToPage: (page: number) => void;
  setLimit: (limit: number) => void;
  refetch: () => Promise<void>;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Custom hook for managing item groups list
 * Handles pagination, filtering, searching, and sorting
 */
export function useItemGroups(
  options: UseItemGroupsOptions = {}
): UseItemGroupsReturn {
  const { initialParams, autoFetch = false } = options;

  const [itemGroups, setItemGroups] = useState<ItemGroup[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(initialParams?.page || 1);
  const [limit, setLimit] = useState(initialParams?.limit || 25);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Filters
  const [search, setSearch] = useState(initialParams?.search || "");
  const [category, setCategory] = useState<ProductCategory | "ALL">(
    initialParams?.category || "ALL"
  );
  const [sortBy, setSortBy] = useState<ItemGroupQueryParams["sortBy"]>(
    initialParams?.sortBy || "name"
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    initialParams?.sortOrder || "asc"
  );

  const fetchItemGroups = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params: ItemGroupQueryParams = {
        page,
        limit,
        search: search.trim() || undefined,
        category: category !== "ALL" ? category : undefined,
        sortBy,
        sortOrder,
      };

      const response = await itemGroupService.getItemGroups(params);
      if (response.data) {
        setItemGroups(response.data.itemGroups);
        setTotal(response.data.total);
        setPage(response.data.page);
        setLimit(response.data.limit);
        setTotalPages(response.data.totalPages);
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch item groups"));
      setItemGroups([]);
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, search, category, sortBy, sortOrder]);

  useEffect(() => {
    if (autoFetch) {
      fetchItemGroups();
    }
  }, [autoFetch, fetchItemGroups]);

  const goToPage = useCallback((newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  }, [totalPages]);

  const handleSetLimit = useCallback((newLimit: number) => {
    setLimit(newLimit);
    setPage(1); // Reset to first page when changing limit
  }, []);

  const refetch = useCallback(async () => {
    await fetchItemGroups();
  }, [fetchItemGroups]);

  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  return {
    itemGroups,
    total,
    page,
    limit,
    totalPages,
    isLoading,
    error,
    search,
    setSearch,
    category,
    setCategory,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    goToPage,
    setLimit: handleSetLimit,
    refetch,
    hasNextPage,
    hasPreviousPage,
  };
}

