/**
 * useAccount Hook
 * Business logic for managing a single account with React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { accountService, type Account, type CreateAccountData, type UpdateAccountData } from "@/services/accountService";
import { toast } from "sonner";

export interface UseAccountOptions {
  accountId: string;
  enabled?: boolean;
}

export interface UseAccountReturn {
  account: Account | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  updateMutation: ReturnType<typeof useMutation<Account, Error, UpdateAccountData>>;
  deleteMutation: ReturnType<typeof useMutation<void, Error, string>>;
}

/**
 * Custom hook for managing a single account
 */
export function useAccount(options: UseAccountOptions): UseAccountReturn {
  const { accountId, enabled = true } = options;
  const queryClient = useQueryClient();

  // Fetch account
  const {
    data: account,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["account", accountId],
    queryFn: () => accountService.getAccountById(accountId),
    enabled: enabled && !!accountId,
    staleTime: 5 * 60 * 1000,
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: UpdateAccountData) =>
      accountService.updateAccount(accountId, data),
    onMutate: async (newData) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["account", accountId] });

      // Snapshot previous value
      const previousAccount = queryClient.getQueryData<Account>(["account", accountId]);

      // Optimistically update
      if (previousAccount) {
        queryClient.setQueryData<Account>(["account", accountId], {
          ...previousAccount,
          ...newData,
        });
      }

      return { previousAccount };
    },
    onError: (err, newData, context) => {
      // Rollback on error
      if (context?.previousAccount) {
        queryClient.setQueryData(["account", accountId], context.previousAccount);
      }
      toast.error("Failed to update account", {
        description: err.message,
      });
    },
    onSuccess: () => {
      toast.success("Account updated successfully");
      queryClient.invalidateQueries({ queryKey: ["account", accountId] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => accountService.deleteAccount(id),
    onSuccess: () => {
      toast.success("Account deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: (error) => {
      toast.error("Failed to delete account", {
        description: error.message,
      });
    },
  });

  return {
    account,
    isLoading,
    error: error as Error | null,
    refetch,
    updateMutation,
    deleteMutation,
  };
}



