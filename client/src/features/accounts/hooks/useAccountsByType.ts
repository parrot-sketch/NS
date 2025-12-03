/**
 * useAccountsByType Hook
 * Fetch accounts filtered by type (for dropdowns)
 */

import { useQuery } from "@tanstack/react-query";
import { accountService, type Account, AccountType } from "@/services/accountService";

export interface UseAccountsByTypeOptions {
  type: AccountType;
  enabled?: boolean;
}

/**
 * Custom hook for fetching accounts by type
 * Useful for populating dropdowns in forms
 */
export function useAccountsByType(options: UseAccountsByTypeOptions) {
  const { type, enabled = true } = options;

  return useQuery({
    queryKey: ["accounts", "by-type", type],
    queryFn: () => accountService.getAccountsByType(type),
    enabled: enabled && !!type,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}



