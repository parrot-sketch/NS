import { apiClient } from "@/lib/api/client";
import type { NotificationSeverity } from "./notificationService";

export type NotificationDigestFrequency = "NONE" | "DAILY" | "WEEKLY";

export interface NotificationPreferences {
  emailEnabled: boolean;
  smsEnabled: boolean;
  inAppEnabled: boolean;
  criticalViaEmail: boolean;
  criticalViaSms: boolean;
  digestFrequency: NotificationDigestFrequency;
}

export interface UpdateNotificationPreferencesInput {
  emailEnabled?: boolean;
  smsEnabled?: boolean;
  inAppEnabled?: boolean;
  criticalViaEmail?: boolean;
  criticalViaSms?: boolean;
  digestFrequency?: NotificationDigestFrequency;
}

class NotificationPreferencesService {
  private readonly basePath = "/notifications/preferences/me";

  async getMyPreferences(): Promise<NotificationPreferences> {
    return apiClient.get<NotificationPreferences>(this.basePath);
  }

  async updateMyPreferences(payload: UpdateNotificationPreferencesInput): Promise<NotificationPreferences> {
    return apiClient.put<NotificationPreferences>(this.basePath, payload);
  }
}

export const notificationPreferencesService = new NotificationPreferencesService();



