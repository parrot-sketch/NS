import { apiClient } from "@/lib/api/client";

export type NotificationSeverity = "INFO" | "WARNING" | "CRITICAL";
export type NotificationChannel = "IN_APP" | "EMAIL" | "SMS" | "WEBHOOK";
export type NotificationStatus = "UNREAD" | "READ" | "ARCHIVED";

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  severity: NotificationSeverity;
  channel: NotificationChannel;
  resource?: string;
  resourceId?: string;
  locationId?: string;
  status: NotificationStatus;
  readAt?: string | null;
  metadata?: Record<string, any> | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: Notification[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface NotificationQueryParams {
  page?: number;
  limit?: number;
  status?: NotificationStatus;
  severity?: NotificationSeverity;
  search?: string;
  resource?: string;
  locationId?: string;
}

class NotificationService {
  private readonly basePath = "/notifications";

  async getNotifications(params?: NotificationQueryParams): Promise<NotificationListResponse> {
    return apiClient.get<NotificationListResponse>(this.basePath, { params });
  }

  async markAsRead(id: string): Promise<Notification> {
    return apiClient.patch<Notification>(`${this.basePath}/${id}/read`, {});
  }

  async markAllAsRead(): Promise<void> {
    await apiClient.patch<void>(`${this.basePath}/mark-all-read`, {});
  }
}

export const notificationService = new NotificationService();



