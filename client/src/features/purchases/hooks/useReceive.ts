/**
 * useReceive Hook
 * Business logic for managing a single purchase receive with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { receiveService, type PurchaseReceive, type CreateReceiveData, type UpdateReceiveData, ReceiveStatus } from "@/services/receiveService";
import { toast } from "sonner";

export interface UseReceiveOptions {
  receiveId: string;
  enabled?: boolean;
}

export interface UseReceiveReturn {
  receive: PurchaseReceive | null;
  isLoading: boolean;
  error: Error | null;
  updateReceive: ReturnType<typeof useMutation<PurchaseReceive, Error, UpdateReceiveData>>;
  deleteReceive: ReturnType<typeof useMutation<void, Error, string>>;
  refetch: () => void;
}

/**
 * Custom hook for managing a single purchase receive
 * Includes mutations for update and delete with optimistic updates
 */
export function useReceive(options: UseReceiveOptions): UseReceiveReturn {
  const { receiveId, enabled = true } = options;
  const queryClient = useQueryClient();

  // Fetch single receive
  const { data: receive, isLoading, error, refetch } = useQuery({
    queryKey: ["purchase-receive", receiveId],
    queryFn: async () => {
      return await receiveService.getReceiveById(receiveId);
    },
    enabled: enabled && !!receiveId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: (failureCount, error: any) => {
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false;
      }
      return failureCount < 2;
    },
  });

  // Update receive mutation
  const updateReceive = useMutation({
    mutationFn: async (data: UpdateReceiveData) => {
      return await receiveService.updateReceive(receiveId, data);
    },
    onMutate: async (newData) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["purchase-receive", receiveId] });

      // Snapshot previous value
      const previousReceive = queryClient.getQueryData<PurchaseReceive>([
        "purchase-receive",
        receiveId,
      ]);

      // Optimistically update
      if (previousReceive) {
        queryClient.setQueryData<PurchaseReceive>(
          ["purchase-receive", receiveId],
          {
            ...previousReceive,
            ...newData,
            receiveDate: newData.receiveDate || previousReceive.receiveDate,
            updatedAt: new Date().toISOString(),
          } as PurchaseReceive
        );
      }

      return { previousReceive };
    },
    onError: (err, newData, context) => {
      // Rollback on error
      if (context?.previousReceive) {
        queryClient.setQueryData(
          ["purchase-receive", receiveId],
          context.previousReceive
        );
      }
      toast.error("Failed to update receive", {
        description: err.message || "An error occurred",
      });
    },
    onSuccess: (data) => {
      // Update cache with server response
      queryClient.setQueryData(["purchase-receive", receiveId], data);
      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: ["purchase-receives"] });
      toast.success("Receive updated successfully");
    },
  });

  // Delete receive mutation
  const deleteReceive = useMutation({
    mutationFn: async (id: string) => {
      return await receiveService.deleteReceive(id);
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["purchase-receive", receiveId] });
      const previousReceive = queryClient.getQueryData<PurchaseReceive>([
        "purchase-receive",
        receiveId,
      ]);
      return { previousReceive };
    },
    onError: (err, id, context) => {
      if (context?.previousReceive) {
        queryClient.setQueryData(
          ["purchase-receive", receiveId],
          context.previousReceive
        );
      }
      toast.error("Failed to delete receive", {
        description: err.message || "An error occurred",
      });
    },
    onSuccess: () => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: ["purchase-receive", receiveId] });
      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: ["purchase-receives"] });
      toast.success("Receive deleted successfully");
    },
  });

  return {
    receive: receive || null,
    isLoading,
    error: error as Error | null,
    updateReceive,
    deleteReceive,
    refetch,
  };
}



