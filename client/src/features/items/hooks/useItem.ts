/**
 * useItem Hook
 * Business logic for managing a single item with React Query
 * Handles fetching, updating, deleting single item
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { itemService } from "@/services/itemService";
import type { Item, UpdateItemData } from "../types/item";
import type { ApiResponse } from "@/types";

export interface UseItemOptions {
  id: string;
  autoFetch?: boolean;
}

export interface UseItemReturn {
  item: Item | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  updateItem: (data: Partial<UpdateItemData>) => Promise<void>;
  deleteItem: () => Promise<void>;
  isUpdating: boolean;
  isDeleting: boolean;
}

/**
 * Custom hook for managing a single item with React Query
 */
export function useItem(options: UseItemOptions): UseItemReturn {
  const { id, autoFetch = true } = options;
  const queryClient = useQueryClient();

  // Fetch item
  const {
    data: item,
    isLoading,
    error,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: ["items", id],
    queryFn: async () => {
      const response = await itemService.getItemById(id);
      if (response.data) {
        return response.data;
      }
      throw new Error("Item not found");
    },
    enabled: autoFetch && !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Update item mutation
  const updateMutation = useMutation({
    mutationFn: (data: Partial<UpdateItemData>) =>
      itemService.updateItem(id, data),
    onSuccess: (response) => {
      // Update cache with new data
      if (response.data) {
        queryClient.setQueryData(["items", id], response.data);
      }
      // Invalidate list to refetch
      queryClient.invalidateQueries({ queryKey: ["items"] });
    },
  });

  // Delete item mutation
  const deleteMutation = useMutation({
    mutationFn: () => itemService.deleteItem(id),
    onSuccess: () => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: ["items", id] });
      // Invalidate list to refetch
      queryClient.invalidateQueries({ queryKey: ["items"] });
    },
  });

  const updateItem = async (data: Partial<UpdateItemData>) => {
    await updateMutation.mutateAsync(data);
  };

  const deleteItem = async () => {
    await deleteMutation.mutateAsync();
  };

  return {
    item: item || null,
    isLoading,
    error: error as Error | null,
    refetch: () => {
      refetchQuery();
    },
    updateItem,
    deleteItem,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
