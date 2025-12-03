/**
 * usePayment Hook
 * Business logic for managing a single payment with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentService, type Payment, type CreatePaymentData, type UpdatePaymentData } from "@/services/paymentService";
import { toast } from "sonner";

export interface UsePaymentOptions {
  paymentId: string;
  enabled?: boolean;
}

export interface UsePaymentReturn {
  payment: Payment | null;
  isLoading: boolean;
  error: Error | null;
  updatePayment: ReturnType<typeof useMutation<Payment, Error, UpdatePaymentData>>;
  deletePayment: ReturnType<typeof useMutation<void, Error, string>>;
  refetch: () => void;
}

/**
 * Custom hook for managing a single payment
 * Includes mutations for update and delete with optimistic updates
 */
export function usePayment(options: UsePaymentOptions): UsePaymentReturn {
  const { paymentId, enabled = true } = options;
  const queryClient = useQueryClient();

  // Fetch single payment
  const { data: payment, isLoading, error, refetch } = useQuery({
    queryKey: ["payment", paymentId],
    queryFn: async () => {
      return await paymentService.getPaymentById(paymentId);
    },
    enabled: enabled && !!paymentId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: (failureCount, error: any) => {
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false;
      }
      return failureCount < 2;
    },
  });

  // Update payment mutation
  const updatePayment = useMutation({
    mutationFn: async (data: UpdatePaymentData) => {
      return await paymentService.updatePayment(paymentId, data);
    },
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: ["payment", paymentId] });
      const previousPayment = queryClient.getQueryData<Payment>([
        "payment",
        paymentId,
      ]);

      if (previousPayment) {
        queryClient.setQueryData<Payment>(
          ["payment", paymentId],
          {
            ...previousPayment,
            ...newData,
            paymentDate: newData.paymentDate || previousPayment.paymentDate,
            updatedAt: new Date().toISOString(),
          } as Payment
        );
      }

      return { previousPayment };
    },
    onError: (err, newData, context) => {
      if (context?.previousPayment) {
        queryClient.setQueryData(
          ["payment", paymentId],
          context.previousPayment
        );
      }
      toast.error("Failed to update payment", {
        description: err.message || "An error occurred",
      });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["payment", paymentId], data);
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["bills"] }); // Refresh bills (status may have changed)
      toast.success("Payment updated successfully");
    },
  });

  // Delete payment mutation
  const deletePayment = useMutation({
    mutationFn: async (id: string) => {
      return await paymentService.deletePayment(id);
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["payment", paymentId] });
      const previousPayment = queryClient.getQueryData<Payment>([
        "payment",
        paymentId,
      ]);
      return { previousPayment };
    },
    onError: (err, id, context) => {
      if (context?.previousPayment) {
        queryClient.setQueryData(
          ["payment", paymentId],
          context.previousPayment
        );
      }
      toast.error("Failed to delete payment", {
        description: err.message || "An error occurred",
      });
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["payment", paymentId] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["bills"] }); // Refresh bills (status may have changed)
      toast.success("Payment deleted successfully");
    },
  });

  return {
    payment: payment || null,
    isLoading,
    error: error as Error | null,
    updatePayment,
    deletePayment,
    refetch,
  };
}



