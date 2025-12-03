import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuditLogResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ description: 'User ID who performed the action', required: false })
  userId?: string | null;

  @ApiPropertyOptional({ description: 'User display name', required: false })
  userName?: string | null;

  @ApiProperty({ description: 'Action performed (CREATE, READ, UPDATE, DELETE)' })
  action!: string;

  @ApiProperty({ description: 'Resource name (e.g. InventoryAdjustment, Expense)' })
  resource!: string;

  @ApiProperty({ description: 'Resource ID', required: false })
  resourceId?: string | null;

  @ApiPropertyOptional({
    description: 'Human readable label for the resource (e.g. EXP-0001, ADJ-0001)',
  })
  resourceLabel?: string | null;

  @ApiPropertyOptional({ description: 'Location ID', required: false })
  locationId?: string | null;

  @ApiPropertyOptional({ description: 'Location name', required: false })
  locationName?: string | null;

  @ApiProperty({ description: 'IP address', required: false })
  ipAddress?: string | null;

  @ApiProperty({ description: 'User agent', required: false })
  userAgent?: string | null;

  @ApiProperty({ description: 'Structured changes payload', required: false })
  changes?: any;

  @ApiProperty({ description: 'Status of the action (SUCCESS, FAILURE)' })
  status!: string;

  @ApiProperty({ description: 'Timestamp of the action' })
  timestamp!: Date;
}

export class AuditLogListResponseDto {
  @ApiProperty({ type: [AuditLogResponseDto] })
  items!: AuditLogResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
