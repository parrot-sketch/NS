import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  inventoryAdjustmentService,
  type InventoryAdjustmentQueryParams,
  type CreateInventoryAdjustmentData,
  type UpdateInventoryAdjustmentData,
} from '@/services/inventoryAdjustmentService';

/**
 * Hook for fetching list of inventory adjustments
 */
export function useInventoryAdjustments(params?: InventoryAdjustmentQueryParams) {
  return useQuery({
    queryKey: ['inventory-adjustments', params],
    queryFn: () => inventoryAdjustmentService.getAdjustments(params),
  });
}

/**
 * Hook for fetching single inventory adjustment
 */
export function useInventoryAdjustment(id: string | null) {
  return useQuery({
    queryKey: ['inventory-adjustment', id],
    queryFn: () => (id ? inventoryAdjustmentService.getAdjustment(id) : null),
    enabled: !!id,
  });
}

/**
 * Hook for creating inventory adjustment
 */
export function useCreateInventoryAdjustment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateInventoryAdjustmentData) =>
      inventoryAdjustmentService.createAdjustment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

/**
 * Hook for updating inventory adjustment
 */
export function useUpdateInventoryAdjustment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInventoryAdjustmentData }) =>
      inventoryAdjustmentService.updateAdjustment(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['inventory-adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-adjustment', variables.id] });
    },
  });
}

/**
 * Hook for deleting inventory adjustment
 */
export function useDeleteInventoryAdjustment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => inventoryAdjustmentService.deleteAdjustment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

