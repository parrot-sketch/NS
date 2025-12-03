import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { AuditLogQueryDto } from '../../presentation/dtos/audit-log-query.dto';
import {
  AuditLogListResponseDto,
  AuditLogResponseDto,
} from '../../presentation/dtos/audit-log-response.dto';

export type AuditAction = 'CREATE' | 'READ' | 'UPDATE' | 'DELETE';
export type AuditStatus = 'SUCCESS' | 'FAILURE';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Write a generic audit log entry.
   * This is intentionally lightweight so it can be called from any module.
   */
  async log(params: {
    userId?: string | null;
    action: AuditAction;
    resource: string;
    resourceId?: string | null;
    status?: AuditStatus;
    ipAddress?: string | null;
    userAgent?: string | null;
    changes?: unknown;
    locationId?: string | null;
    resourceLabel?: string | null;
    metadata?: Record<string, any> | null;
  }): Promise<void> {
    const {
      userId,
      action,
      resource,
      resourceId,
      status = 'SUCCESS',
      ipAddress,
      userAgent,
      changes,
      locationId,
      resourceLabel,
      metadata,
    } = params;

    const metadataPayload: Record<string, any> = {
      ...(metadata || {}),
    };
    if (resourceLabel) {
      metadataPayload.resourceLabel = resourceLabel;
    }

    await this.prisma.auditLog.create({
      data: {
        userId: userId || null,
        action,
        resource,
        resourceId: resourceId || null,
        status,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        changes: changes ? (changes as any) : undefined,
        locationId: locationId || null,
        metadata: Object.keys(metadataPayload).length ? metadataPayload : undefined,
      },
    });
  }

  /**
   * Query audit logs with pagination and filtering.
   */
  async findAll(query: AuditLogQueryDto): Promise<AuditLogListResponseDto> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.userId) {
      where.userId = query.userId;
    }
    if (query.resource) {
      where.resource = query.resource;
    }
    if (query.resourceId) {
      where.resourceId = query.resourceId;
    }
    if (query.locationId) {
      where.locationId = query.locationId;
    }
    if (query.action) {
      where.action = query.action;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.dateFrom || query.dateTo) {
      where.timestamp = {};
      if (query.dateFrom) {
        where.timestamp.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        // Include the entire day for dateTo
        const end = new Date(query.dateTo);
        end.setHours(23, 59, 59, 999);
        where.timestamp.lte = end;
      }
    }
    if (query.search) {
      where.OR = [
        { action: { contains: query.search, mode: 'insensitive' } },
        { resource: { contains: query.search, mode: 'insensitive' } },
        { status: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [query.sortBy || 'timestamp']: query.sortOrder || 'desc',
        },
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          location: {
            select: { id: true, name: true, code: true },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      items: items.map((log) => this.mapToResponseDto(log)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  async findOne(id: string): Promise<AuditLogResponseDto> {
    const log = await this.prisma.auditLog.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        location: {
          select: { id: true, name: true, code: true },
        },
      },
    });

    if (!log) {
      throw new NotFoundException(`Audit log with ID "${id}" not found`);
    }

    return this.mapToResponseDto(log);
  }

  private mapToResponseDto(log: any): AuditLogResponseDto {
    const metadata = (log.metadata || {}) as Record<string, any>;

    return {
      id: log.id,
      userId: log.userId,
      userName: log.user
        ? `${log.user.firstName ?? ''} ${log.user.lastName ?? ''}`.trim() || log.user.email
        : null,
      action: log.action,
      resource: log.resource,
      resourceId: log.resourceId,
      resourceLabel: metadata.resourceLabel ?? null,
      locationId: log.locationId ?? null,
      locationName: log.location?.name ?? null,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      changes: log.changes,
      status: log.status,
      timestamp: log.timestamp,
    };
  }
}
