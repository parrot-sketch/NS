import { useQuery } from "@tanstack/react-query";
import { notificationService, type NotificationListResponse, type NotificationStatus, type NotificationSeverity } from "@/services/notificationService";

export interface UseNotificationsOptions {
  status?: NotificationStatus;
  severity?: NotificationSeverity;
  page?: number;
  limit?: number;
}

export interface UseNotificationsReturn {
  notifications: NotificationListResponse | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useNotifications(options: UseNotificationsOptions = {}): UseNotificationsReturn {
  const { status, severity, page = 1, limit = 20 } = options;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["notifications", { status, severity, page, limit }],
    queryFn: async () =>
      notificationService.getNotifications({
        status,
        severity,
        page,
        limit,
      }),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    placeholderData: (prev) => prev,
  });

  return {
    notifications: data || null,
    isLoading: isLoading && !data,
    error: error as Error | null,
    refetch,
  };
}



