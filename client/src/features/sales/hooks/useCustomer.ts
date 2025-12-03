/**
 * useCustomer Hook
 * Business logic for managing a single customer with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customerService, type Customer, type UpdateCustomerData } from "@/services/customerService";

export interface UseCustomerOptions {
  id: string;
  autoFetch?: boolean;
}

export interface UseCustomerReturn {
  customer: Customer | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  updateCustomer: (data: Partial<UpdateCustomerData>) => Promise<void>;
  deleteCustomer: () => Promise<void>;
  isUpdating: boolean;
  isDeleting: boolean;
}

export function useCustomer(options: UseCustomerOptions): UseCustomerReturn {
  const { id, autoFetch = true } = options;
  const queryClient = useQueryClient();

  const { data: customer, isLoading, error, refetch } = useQuery({
    queryKey: ["customers", id],
    queryFn: async () => {
      if (!id) return null;
      return await customerService.getCustomerById(id);
    },
    enabled: autoFetch && !!id,
    staleTime: 5 * 60 * 1000,
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<UpdateCustomerData>) => customerService.updateCustomer(id, data),
    onSuccess: (customer) => {
      if (customer && customer.id) {
        queryClient.setQueryData(["customers", id], customer);
        queryClient.invalidateQueries({ queryKey: ["customers"] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => customerService.deleteCustomer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });

  return {
    customer: customer || null,
    isLoading,
    error: error as Error | null,
    refetch,
    updateCustomer: async (data: Partial<UpdateCustomerData>) => {
      await updateMutation.mutateAsync(data);
    },
    deleteCustomer: async () => {
      await deleteMutation.mutateAsync();
    },
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}



