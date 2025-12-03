/**
 * useSalesOrder Hook
 * Business logic for managing a single sales order with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { salesOrderService, type SalesOrder, type UpdateSalesOrderData, type SalesOrderStatus } from "@/services/salesOrderService";

export interface UseSalesOrderOptions {
  id: string;
  autoFetch?: boolean;
}

export interface UseSalesOrderReturn {
  salesOrder: SalesOrder | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  updateSalesOrder: (data: Partial<UpdateSalesOrderData>) => Promise<void>;
  updateStatus: (status: SalesOrderStatus) => Promise<void>;
  deleteSalesOrder: () => Promise<void>;
  isUpdating: boolean;
  isDeleting: boolean;
}

export function useSalesOrder(options: UseSalesOrderOptions): UseSalesOrderReturn {
  const { id, autoFetch = true } = options;
  const queryClient = useQueryClient();

  const { data: salesOrder, isLoading, error, refetch } = useQuery({
    queryKey: ["sales-orders", id],
    queryFn: async () => {
      if (!id) return null;
      return await salesOrderService.getSalesOrderById(id);
    },
    enabled: autoFetch && !!id,
    staleTime: 5 * 60 * 1000,
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<UpdateSalesOrderData>) => salesOrderService.updateSalesOrder(id, data),
    onSuccess: (salesOrder) => {
      if (salesOrder && salesOrder.id) {
        queryClient.setQueryData(["sales-orders", id], salesOrder);
        queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      }
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: SalesOrderStatus) => salesOrderService.updateSalesOrderStatus(id, status),
    onSuccess: (salesOrder) => {
      if (salesOrder && salesOrder.id) {
        queryClient.setQueryData(["sales-orders", id], salesOrder);
        queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => salesOrderService.deleteSalesOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
    },
  });

  return {
    salesOrder: salesOrder || null,
    isLoading,
    error: error as Error | null,
    refetch,
    updateSalesOrder: async (data: Partial<UpdateSalesOrderData>) => {
      await updateMutation.mutateAsync(data);
    },
    updateStatus: async (status: SalesOrderStatus) => {
      await updateStatusMutation.mutateAsync(status);
    },
    deleteSalesOrder: async () => {
      await deleteMutation.mutateAsync();
    },
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}



