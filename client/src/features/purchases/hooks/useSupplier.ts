/**
 * useSupplier Hook
 * Business logic for managing a single supplier/vendor with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supplierService, type Supplier, type UpdateSupplierData } from "@/services/supplierService";

export interface UseSupplierOptions {
  id: string;
  autoFetch?: boolean;
}

export interface UseSupplierReturn {
  supplier: Supplier | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  updateSupplier: (data: Partial<UpdateSupplierData>) => Promise<void>;
  deleteSupplier: () => Promise<void>;
  isUpdating: boolean;
  isDeleting: boolean;
}

/**
 * Custom hook for managing a single supplier
 */
export function useSupplier(options: UseSupplierOptions): UseSupplierReturn {
  const { id, autoFetch = true } = options;
  const queryClient = useQueryClient();

  const { data: supplier, isLoading, error, refetch } = useQuery({
    queryKey: ["suppliers", id],
    queryFn: async () => {
      if (!id) return null;
      // Backend returns SupplierResponseDto directly, not wrapped in ApiResponse
      return await supplierService.getSupplierById(id);
    },
    enabled: autoFetch && !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<UpdateSupplierData>) => supplierService.updateSupplier(id, data),
    onSuccess: (supplier) => {
      if (supplier && supplier.id) {
        queryClient.setQueryData(["suppliers", id], supplier);
        queryClient.invalidateQueries({ queryKey: ["suppliers"] }); // Invalidate list
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => supplierService.deleteSupplier(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] }); // Invalidate list
    },
  });

  return {
    supplier: supplier || null,
    isLoading,
    error: error as Error | null,
    refetch,
    updateSupplier: async (data: Partial<UpdateSupplierData>) => {
      await updateMutation.mutateAsync(data);
    },
    deleteSupplier: async () => {
      await deleteMutation.mutateAsync();
    },
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

