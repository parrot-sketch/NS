import { Injectable } from '@nestjs/common';
import {
  Prisma,
  NotificationStatus,
  NotificationSeverity,
  NotificationChannel,
  NotificationDigestFrequency,
} from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { NotificationQueryDto } from '../../presentation/dtos/notification-query.dto';
import {
  NotificationListResponseDto,
  NotificationResponseDto,
} from '../../presentation/dtos/notification-response.dto';
import {
  NotificationPreferencesResponseDto,
  UpdateNotificationPreferencesDto,
} from '../../presentation/dtos/notification-preferences.dto';

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Internal helper to create a notification.
   * This will be used by other modules (inventory, purchases, etc.).
   */
  async createNotification(params: {
    userId?: string | null;
    type: string;
    title: string;
    body: string;
    severity?: NotificationSeverity;
    channel?: NotificationChannel;
    resource?: string | null;
    resourceId?: string | null;
    locationId?: string | null;
    metadata?: Prisma.JsonValue;
  }): Promise<NotificationResponseDto> {
    const {
      userId,
      type,
      title,
      body,
      severity = NotificationSeverity.INFO,
      channel = NotificationChannel.IN_APP,
      resource,
      resourceId,
      locationId,
      metadata,
    } = params;

    const notification = await this.prisma.notification.create({
      data: {
        userId: userId || null,
        type,
        title,
        body,
        severity,
        channel,
        resource: resource || null,
        resourceId: resourceId || null,
        locationId: locationId || null,
        status: NotificationStatus.UNREAD,
        metadata: metadata || undefined,
      },
    });

    return this.mapToResponseDto(notification);
  }

  /**
   * List notifications for a given user with basic filtering.
   */
  async findForUser(
    userId: string,
    query: NotificationQueryDto,
  ): Promise<NotificationListResponseDto> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = {
      userId,
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.severity) {
      where.severity = query.severity;
    }

    if (query.resource) {
      where.resource = query.resource;
    }

    if (query.locationId) {
      where.locationId = query.locationId;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { body: { contains: query.search, mode: 'insensitive' } },
        { resource: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      items: items.map((n) => this.mapToResponseDto(n)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  async markAsRead(userId: string, notificationId: string): Promise<NotificationResponseDto> {
    const notification = await this.prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
      },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date(),
      },
    });

    // If nothing was updated, fetch to return current state or throw later if needed
    const updated = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!updated) {
      // For foundation: return a minimal object; in the future we might throw NotFound
      throw new Error(
        `Notification with ID "${notificationId}" not found or does not belong to this user.`,
      );
    }

    return this.mapToResponseDto(updated);
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: {
        userId,
        status: NotificationStatus.UNREAD,
      },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date(),
      },
    });
  }

  private mapToResponseDto(notification: any): NotificationResponseDto {
    return {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      severity: notification.severity,
      channel: notification.channel,
      resource: notification.resource || undefined,
      resourceId: notification.resourceId || undefined,
      locationId: notification.locationId || undefined,
      status: notification.status,
      readAt: notification.readAt || undefined,
      metadata: notification.metadata || undefined,
      createdAt: notification.createdAt,
    };
  }

  /**
   * Get or create notification preferences for a user.
   */
  async getPreferencesForUser(userId: string): Promise<NotificationPreferencesResponseDto> {
    let prefs = await this.prisma.userNotificationPreference.findUnique({
      where: { userId },
    });

    if (!prefs) {
      prefs = await this.prisma.userNotificationPreference.create({
        data: {
          userId,
          emailEnabled: true,
          smsEnabled: false,
          inAppEnabled: true,
          criticalViaEmail: true,
          criticalViaSms: false,
          digestFrequency: NotificationDigestFrequency.DAILY,
        },
      });
    }

    return {
      emailEnabled: prefs.emailEnabled,
      smsEnabled: prefs.smsEnabled,
      inAppEnabled: prefs.inAppEnabled,
      criticalViaEmail: prefs.criticalViaEmail,
      criticalViaSms: prefs.criticalViaSms,
      digestFrequency: prefs.digestFrequency,
    };
  }

  /**
   * Update notification preferences for a user.
   */
  async updatePreferencesForUser(
    userId: string,
    payload: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreferencesResponseDto> {
    const prefs = await this.prisma.userNotificationPreference.upsert({
      where: { userId },
      create: {
        userId,
        emailEnabled: payload.emailEnabled ?? true,
        smsEnabled: payload.smsEnabled ?? false,
        inAppEnabled: payload.inAppEnabled ?? true,
        criticalViaEmail: payload.criticalViaEmail ?? true,
        criticalViaSms: payload.criticalViaSms ?? false,
        digestFrequency: payload.digestFrequency ?? NotificationDigestFrequency.DAILY,
      },
      update: {
        ...(payload.emailEnabled !== undefined ? { emailEnabled: payload.emailEnabled } : {}),
        ...(payload.smsEnabled !== undefined ? { smsEnabled: payload.smsEnabled } : {}),
        ...(payload.inAppEnabled !== undefined ? { inAppEnabled: payload.inAppEnabled } : {}),
        ...(payload.criticalViaEmail !== undefined
          ? { criticalViaEmail: payload.criticalViaEmail }
          : {}),
        ...(payload.criticalViaSms !== undefined ? { criticalViaSms: payload.criticalViaSms } : {}),
        ...(payload.digestFrequency !== undefined
          ? { digestFrequency: payload.digestFrequency }
          : {}),
      },
    });

    return {
      emailEnabled: prefs.emailEnabled,
      smsEnabled: prefs.smsEnabled,
      inAppEnabled: prefs.inAppEnabled,
      criticalViaEmail: prefs.criticalViaEmail,
      criticalViaSms: prefs.criticalViaSms,
      digestFrequency: prefs.digestFrequency,
    };
  }
}
