import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  locationTransferService,
  type LocationTransferQueryParams,
  type CreateLocationTransferData,
  type ApproveTransferData,
  type RejectTransferData,
  type ShipTransferData,
  type ReceiveTransferData,
} from '@/services/locationTransferService';

/**
 * Hook for fetching list of location transfers
 */
export function useTransfers(params?: LocationTransferQueryParams) {
  return useQuery({
    queryKey: ['location-transfers', params],
    queryFn: () => locationTransferService.getTransfers(params),
  });
}

/**
 * Hook for fetching single location transfer
 */
export function useTransfer(id: string | null) {
  return useQuery({
    queryKey: ['location-transfer', id],
    queryFn: () => (id ? locationTransferService.getTransfer(id) : null),
    enabled: !!id,
  });
}

/**
 * Hook for fetching in-transit inventory
 */
export function useInTransitInventory(locationId?: string) {
  return useQuery({
    queryKey: ['location-transfers', 'in-transit', locationId],
    queryFn: () => locationTransferService.getInTransitInventory(locationId),
  });
}

/**
 * Hook for creating location transfer
 */
export function useCreateTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateLocationTransferData) =>
      locationTransferService.createTransfer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['location-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

/**
 * Hook for approving transfer
 */
export function useApproveTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ApproveTransferData }) =>
      locationTransferService.approveTransfer(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['location-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['location-transfer', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

/**
 * Hook for rejecting transfer
 */
export function useRejectTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RejectTransferData }) =>
      locationTransferService.rejectTransfer(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['location-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['location-transfer', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

/**
 * Hook for shipping transfer
 */
export function useShipTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ShipTransferData }) =>
      locationTransferService.shipTransfer(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['location-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['location-transfer', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

/**
 * Hook for receiving transfer
 */
export function useReceiveTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ReceiveTransferData }) =>
      locationTransferService.receiveTransfer(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['location-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['location-transfer', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

/**
 * Hook for cancelling transfer
 */
export function useCancelTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => locationTransferService.cancelTransfer(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['location-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['location-transfer', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

