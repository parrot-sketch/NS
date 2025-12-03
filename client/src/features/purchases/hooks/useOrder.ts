/**
 * useOrder Hook
 * Business logic for managing a single purchase order with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orderService, type Order, type UpdateOrderData, type OrderStatus } from "@/services/orderService";

export interface UseOrderOptions {
  id: string;
  autoFetch?: boolean;
}

export interface UseOrderReturn {
  order: Order | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  updateOrder: (data: Partial<UpdateOrderData>) => Promise<void>;
  updateStatus: (status: OrderStatus) => Promise<void>;
  deleteOrder: () => Promise<void>;
  isUpdating: boolean;
  isDeleting: boolean;
}

/**
 * Custom hook for managing a single purchase order
 */
export function useOrder(options: UseOrderOptions): UseOrderReturn {
  const { id, autoFetch = true } = options;
  const queryClient = useQueryClient();

  const { data: order, isLoading, error, refetch } = useQuery({
    queryKey: ["orders", id],
    queryFn: async () => {
      if (!id) return null;
      // Backend returns OrderResponseDto directly, not wrapped in ApiResponse
      return await orderService.getOrderById(id);
    },
    enabled: autoFetch && !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<UpdateOrderData>) => orderService.updateOrder(id, data),
    // Optimistic update: Update UI immediately, rollback on error
    onMutate: async (newData) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["orders", id] });

      // Snapshot previous value
      const previousOrder = queryClient.getQueryData<Order>(["orders", id]);

      // Optimistically update cache (exclude items as they have different types)
      if (previousOrder) {
        const { items, ...safeData } = newData;
        queryClient.setQueryData<Order>(["orders", id], {
          ...previousOrder,
          ...safeData,
          updatedAt: new Date().toISOString(),
        } as Order);
      }

      return { previousOrder };
    },
    onError: (err, newData, context) => {
      // Rollback on error
      if (context?.previousOrder) {
        queryClient.setQueryData(["orders", id], context.previousOrder);
      }
    },
    onSuccess: (updatedOrder) => {
      if (updatedOrder && updatedOrder.id) {
        // Update cache with server response
        queryClient.setQueryData(["orders", id], updatedOrder);
        // Invalidate list to ensure consistency
        queryClient.invalidateQueries({ 
          queryKey: ["orders"],
          refetchType: "active", // Only refetch active queries
        });
      }
    },
    onSettled: () => {
      // Always refetch to ensure we have the latest data
      queryClient.invalidateQueries({ queryKey: ["orders", id] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: OrderStatus) => orderService.updateOrderStatus(id, status),
    // Optimistic update for status changes
    onMutate: async (newStatus) => {
      await queryClient.cancelQueries({ queryKey: ["orders", id] });
      const previousOrder = queryClient.getQueryData<Order>(["orders", id]);

      if (previousOrder) {
        queryClient.setQueryData<Order>(["orders", id], {
          ...previousOrder,
          status: newStatus,
          updatedAt: new Date().toISOString(),
        });
      }

      return { previousOrder };
    },
    onError: (err, newStatus, context) => {
      if (context?.previousOrder) {
        queryClient.setQueryData(["orders", id], context.previousOrder);
      }
    },
    onSuccess: (updatedOrder) => {
      if (updatedOrder && updatedOrder.id) {
        queryClient.setQueryData(["orders", id], updatedOrder);
        queryClient.invalidateQueries({ 
          queryKey: ["orders"],
          refetchType: "active",
        });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => orderService.deleteOrder(id),
    // Optimistic update: Remove from cache immediately
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["orders", id] });
      const previousOrder = queryClient.getQueryData<Order>(["orders", id]);

      // Remove from cache immediately
      queryClient.removeQueries({ queryKey: ["orders", id] });

      return { previousOrder };
    },
    onError: (err, variables, context) => {
      // Rollback: Restore previous order if delete fails
      if (context?.previousOrder) {
        queryClient.setQueryData(["orders", id], context.previousOrder);
      }
    },
    onSuccess: () => {
      // Invalidate list to update counts
      queryClient.invalidateQueries({ 
        queryKey: ["orders"],
        refetchType: "active",
      });
    },
  });

  return {
    order: order || null,
    isLoading,
    error: error as Error | null,
    refetch,
    updateOrder: async (data: Partial<UpdateOrderData>) => {
      await updateMutation.mutateAsync(data);
    },
    updateStatus: async (status: OrderStatus) => {
      await updateStatusMutation.mutateAsync(status);
    },
    deleteOrder: async () => {
      await deleteMutation.mutateAsync();
    },
    isUpdating: updateMutation.isPending || updateStatusMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

