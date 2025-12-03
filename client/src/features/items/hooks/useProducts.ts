/**
 * useProducts Hook
 * Enterprise-grade hook for context-aware product selection
 * Handles different product selection contexts with proper caching and error handling
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { itemService } from "@/services/itemService";
import type { Item, ItemQueryParams, ItemListResponse } from "../types/item";
import type { PaginatedResponse } from "@/types";

export type ProductSelectionContext =
  | "purchase_order" // Show products with stock (for reordering)
  | "direct_receive" // Show products with stock (for adding more stock) - can search for products without stock
  | "inventory_adjust" // Show products with stock in location
  | "sales_order"; // Show products with available stock

export interface UseProductsOptions {
  context?: ProductSelectionContext;
  locationId?: string;
  search?: string;
  limit?: number;
  enabled?: boolean;
}

export interface UseProductsReturn {
  products: Item[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  hasMore: boolean;
  total: number;
}

/**
 * Custom hook for context-aware product selection
 * Uses React Query for optimal caching and performance
 */
export function useProducts(options: UseProductsOptions = {}): UseProductsReturn {
  const {
    context = "direct_receive",
    locationId,
    search,
    limit = 100,
    enabled = true,
  } = options;

  // Build query parameters based on context
  const queryParams = useMemo<ItemQueryParams>(() => {
    const params: ItemQueryParams = {
      limit,
      status: "ACTIVE",
      ...(search && { search }),
    };

    // Add context-specific filters
    // For direct_receive, show products with stock by default (most common case)
    // But if user is searching, allow all products (so they can add initial stock)
    if (context === "purchase_order" || context === "inventory_adjust" || context === "sales_order") {
      params.hasStock = true;
    } else if (context === "direct_receive") {
      // Show products with stock by default, but allow searching for all products
      // If no search term, filter to products with stock
      if (!search) {
        params.hasStock = true;
      }
      // If searching, don't filter by hasStock - allow all products
    }

    if (locationId && (context === "inventory_adjust" || context === "sales_order")) {
      params.locationId = locationId;
    }

    return params;
  }, [context, locationId, search, limit]);

  // React Query hook with proper caching and error handling
  const {
    data: productsResponse,
    isLoading,
    error,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: ["products", context, locationId, search, limit],
    queryFn: async () => {
      // Determine which service method to use based on context
      let response;
      if (context === "purchase_order" || context === "inventory_adjust" || context === "sales_order") {
        // Use inventory items (products with stock)
        if (locationId && (context === "inventory_adjust" || context === "sales_order")) {
          response = await itemService.getInventoryItemsByLocation(locationId, queryParams);
        } else {
          response = await itemService.getInventoryItems(queryParams);
        }
      } else if (context === "direct_receive") {
        // For direct receive, use inventory items (with stock) by default
        // But if searching, use catalog items to allow products without stock
        if (queryParams.hasStock) {
          response = await itemService.getInventoryItems(queryParams);
        } else {
          // User is searching - allow all products including those without stock
          response = await itemService.getCatalogItems(queryParams);
        }
      } else {
        // Use catalog items (all products)
        response = await itemService.getCatalogItems(queryParams);
      }

      // Handle both response formats (consistent with useItems pattern)
      if ("data" in response && Array.isArray(response.data)) {
        // PaginatedResponse format
        const paginated = response as PaginatedResponse<Item>;
        return {
          products: paginated.data,
          total: paginated.pagination.total,
          hasMore: paginated.pagination.page < paginated.pagination.totalPages,
        };
      } else if ("items" in response && Array.isArray(response.items)) {
        // ItemListResponse format
        const listResponse = response as ItemListResponse;
        return {
          products: listResponse.items,
          total: listResponse.total,
          hasMore: listResponse.page < listResponse.totalPages,
        };
      }

      // Fallback
      return {
        products: [],
        total: 0,
        hasMore: false,
      };
    },
    enabled,
    staleTime: 30 * 1000, // 30 seconds - products don't change frequently
    gcTime: 5 * 60 * 1000, // 5 minutes - keep in cache
    placeholderData: (previousData) => previousData, // Smooth transitions
    retry: (failureCount, error: any) => {
      // Don't retry on 4xx errors (client errors)
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false;
      }
      // Retry up to 2 times for network errors
      return failureCount < 2;
    },
  });

  return {
    products: productsResponse?.products || [],
    isLoading,
    error: error as Error | null,
    refetch: () => {
      refetchQuery();
    },
    hasMore: productsResponse?.hasMore || false,
    total: productsResponse?.total || 0,
  };
}

