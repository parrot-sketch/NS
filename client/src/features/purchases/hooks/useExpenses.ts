/**
 * useExpenses Hook
 * Business logic for managing expenses list with React Query
 */

import { useQuery } from "@tanstack/react-query";
import {
  expenseService,
  type ExpenseQueryParams,
  type ExpenseListResponse,
} from "@/services/expenseService";

export interface UseExpensesOptions {
  params?: ExpenseQueryParams;
  enabled?: boolean;
}

export interface UseExpensesReturn {
  expenses: ExpenseListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useExpenses(options: UseExpensesOptions = {}): UseExpensesReturn {
  const { params = {}, enabled = true } = options;

  const {
    data: expenses,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["expenses", params],
    queryFn: async () => {
      return await expenseService.getExpenses(params);
    },
    enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    placeholderData: (previous) => previous,
    retry: (failureCount, err: any) => {
      if (err?.response?.status >= 400 && err?.response?.status < 500) {
        return false;
      }
      return failureCount < 2;
    },
  });

  return {
    expenses: expenses || null,
    isLoading: isLoading && !expenses,
    error: error as Error | null,
    refetch,
  };
}



