import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationSeverity, NotificationStatus, NotificationChannel } from '@prisma/client';

export class NotificationResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: 'Notification type identifier (e.g. inventory.low_stock)' })
  type!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty({ enum: NotificationSeverity })
  severity!: NotificationSeverity;

  @ApiProperty({ enum: NotificationChannel })
  channel!: NotificationChannel;

  @ApiProperty({
    description: 'Associated resource type (e.g. Product, Order, InventoryAdjustment)',
  })
  @ApiPropertyOptional()
  resource?: string;

  @ApiPropertyOptional()
  resourceId?: string;

  @ApiPropertyOptional()
  locationId?: string;

  @ApiProperty({ enum: NotificationStatus })
  status!: NotificationStatus;

  @ApiPropertyOptional()
  readAt?: Date;

  @ApiPropertyOptional({ description: 'Additional contextual data for rendering the notification' })
  metadata?: Record<string, any>;

  @ApiProperty()
  createdAt!: Date;
}

export class NotificationListResponseDto {
  @ApiProperty({ type: [NotificationResponseDto], description: 'List of notifications' })
  items!: NotificationResponseDto[];

  @ApiProperty({ description: 'Total number of notifications' })
  total!: number;

  @ApiProperty({ description: 'Current page number' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages!: number;
}
