import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dispatchService, type DispatchListParams } from '@/services/dispatchService';
import { toast } from 'sonner';

export function useDispatches(params?: DispatchListParams) {
  return useQuery({
    queryKey: ['dispatches', params],
    queryFn: () => dispatchService.getDispatches(params),
    staleTime: 30 * 1000, // 30 seconds
  });
}

export function useCreateDispatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: dispatchService.createDispatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dispatches'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success('Dispatch created successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create dispatch');
    },
  });
}

export function useUpdateDispatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      dispatchService.updateDispatch(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['dispatches'] });
      queryClient.invalidateQueries({ queryKey: ['dispatch', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success('Dispatch updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update dispatch');
    },
  });
}

export function useUpdateDispatchStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      dispatchService.updateDispatchStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['dispatches'] });
      queryClient.invalidateQueries({ queryKey: ['dispatch', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success('Dispatch status updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update dispatch status');
    },
  });
}

export function useDeleteDispatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: dispatchService.deleteDispatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dispatches'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success('Dispatch deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete dispatch');
    },
  });
}

export function useDispatchById(id: string | null) {
  return useQuery({
    queryKey: ['dispatch', id],
    queryFn: () => (id ? dispatchService.getDispatch(id) : null),
    enabled: !!id,
    staleTime: 30 * 1000,
  });
}

