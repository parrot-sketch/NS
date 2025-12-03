/**
 * useBill Hook
 * Business logic for managing a single bill with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { billService, type Bill, type CreateBillData, type BillStatus } from "@/services/billService";
import { toast } from "sonner";

export interface UseBillOptions {
  billId: string;
  enabled?: boolean;
}

export interface UseBillReturn {
  bill: Bill | null;
  isLoading: boolean;
  error: Error | null;
  updateMutation: ReturnType<typeof useMutation<Bill, Error, Partial<CreateBillData>>>;
  updateStatusMutation: ReturnType<typeof useMutation<Bill, Error, BillStatus>>;
  deleteMutation: ReturnType<typeof useMutation<void, Error, void>>;
  refetch: () => void;
}

/**
 * Custom hook for managing a single bill
 * Production-ready with optimistic updates and error handling
 */
export function useBill(options: UseBillOptions): UseBillReturn {
  const { billId, enabled = true } = options;
  const queryClient = useQueryClient();

  // Fetch bill
  const { data: bill, isLoading, error, refetch } = useQuery({
    queryKey: ["bill", billId],
    queryFn: async () => {
      return await billService.getBillById(billId);
    },
    enabled: enabled && !!billId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error: any) => {
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false;
      }
      return failureCount < 2;
    },
  });

  // Update bill mutation
  const updateMutation = useMutation({
    mutationFn: async (data: Partial<CreateBillData>) => {
      return await billService.updateBill(billId, data);
    },
    onMutate: async (newData) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["bill", billId] });
      await queryClient.cancelQueries({ queryKey: ["bills"] });

      // Snapshot previous value
      const previousBill = queryClient.getQueryData<Bill>(["bill", billId]);

      // Optimistically update (exclude items as they have different types)
      if (previousBill) {
        const { items, ...safeData } = newData;
        queryClient.setQueryData<Bill>(["bill", billId], {
          ...previousBill,
          ...safeData,
        } as Bill);
      }

      return { previousBill };
    },
    onError: (error, newData, context) => {
      // Rollback on error
      if (context?.previousBill) {
        queryClient.setQueryData(["bill", billId], context.previousBill);
      }
      toast.error("Failed to update bill", {
        description: error instanceof Error ? error.message : "An error occurred",
      });
    },
    onSuccess: (updatedBill) => {
      // Update cache
      queryClient.setQueryData(["bill", billId], updatedBill);
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      toast.success("Bill updated successfully");
    },
  });

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (status: BillStatus) => {
      return await billService.updateBillStatus(billId, status);
    },
    onMutate: async (newStatus) => {
      await queryClient.cancelQueries({ queryKey: ["bill", billId] });
      await queryClient.cancelQueries({ queryKey: ["bills"] });

      const previousBill = queryClient.getQueryData<Bill>(["bill", billId]);

      if (previousBill) {
        queryClient.setQueryData<Bill>(["bill", billId], {
          ...previousBill,
          status: newStatus,
        });
      }

      return { previousBill };
    },
    onError: (error, newStatus, context) => {
      if (context?.previousBill) {
        queryClient.setQueryData(["bill", billId], context.previousBill);
      }
      toast.error("Failed to update bill status", {
        description: error instanceof Error ? error.message : "An error occurred",
      });
    },
    onSuccess: (updatedBill) => {
      queryClient.setQueryData(["bill", billId], updatedBill);
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      toast.success("Bill status updated successfully");
    },
  });

  // Delete bill mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await billService.deleteBill(billId);
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["bills"] });
      await queryClient.cancelQueries({ queryKey: ["bill", billId] });
    },
    onError: (error) => {
      toast.error("Failed to delete bill", {
        description: error instanceof Error ? error.message : "An error occurred",
      });
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["bill", billId] });
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      toast.success("Bill deleted successfully");
    },
  });

  return {
    bill: bill || null,
    isLoading: isLoading && !bill,
    error: error as Error | null,
    updateMutation,
    updateStatusMutation,
    deleteMutation,
    refetch,
  };
}



