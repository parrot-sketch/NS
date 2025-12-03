/**
 * useItemGroup Hook
 * Business logic for managing a single item group
 * Separation of concerns: Handles fetching, updating, deleting single item group
 */

import { useState, useEffect, useCallback } from "react";
import { itemGroupService } from "../services/itemGroupService";
import type { ItemGroup, UpdateItemGroupData } from "../types/itemGroup";

export interface UseItemGroupOptions {
  id: string;
  autoFetch?: boolean;
}

export interface UseItemGroupReturn {
  itemGroup: ItemGroup | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  updateItemGroup: (data: Partial<UpdateItemGroupData>) => Promise<void>;
  deleteItemGroup: () => Promise<void>;
  isUpdating: boolean;
  isDeleting: boolean;
}

/**
 * Custom hook for managing a single item group
 */
export function useItemGroup(options: UseItemGroupOptions): UseItemGroupReturn {
  const { id, autoFetch = true } = options;

  const [itemGroup, setItemGroup] = useState<ItemGroup | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchItemGroup = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await itemGroupService.getItemGroupById(id);
      if (response.data) {
        setItemGroup(response.data);
      } else {
        setError(new Error("Item group not found"));
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch item group"));
      setItemGroup(null);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const updateItemGroup = useCallback(
    async (data: Partial<UpdateItemGroupData>) => {
      if (!id) return;

      setIsUpdating(true);
      setError(null);

      try {
        const response = await itemGroupService.updateItemGroup(id, {
          id,
          ...data,
        });
        if (response.data) {
          setItemGroup(response.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Failed to update item group"));
        throw err;
      } finally {
        setIsUpdating(false);
      }
    },
    [id]
  );

  const deleteItemGroup = useCallback(async () => {
    if (!id) return;

    setIsDeleting(true);
    setError(null);

    try {
      await itemGroupService.deleteItemGroup(id);
      setItemGroup(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to delete item group"));
      throw err;
    } finally {
      setIsDeleting(false);
    }
  }, [id]);

  useEffect(() => {
    if (autoFetch) {
      fetchItemGroup();
    }
  }, [fetchItemGroup, autoFetch]);

  return {
    itemGroup,
    isLoading,
    error,
    refetch: fetchItemGroup,
    updateItemGroup,
    deleteItemGroup,
    isUpdating,
    isDeleting,
  };
}

















