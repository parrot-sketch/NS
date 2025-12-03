import { useQuery } from "@tanstack/react-query";
import {
  auditService,
  type AuditLogQueryParams,
  type AuditLogListResponse,
} from "@/services/auditService";

export interface UseAuditLogsOptions {
  params?: AuditLogQueryParams;
  enabled?: boolean;
}

export interface UseAuditLogsReturn {
  logs: AuditLogListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useAuditLogs(options: UseAuditLogsOptions = {}): UseAuditLogsReturn {
  const { params = {}, enabled = true } = options;

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["audit-logs", params],
    queryFn: () => auditService.getAuditLogs(params),
    enabled,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
    placeholderData: (previous) => previous,
  });

  return {
    logs: data || null,
    isLoading: isLoading && !data,
    error: error as Error | null,
    refetch,
  };
}



