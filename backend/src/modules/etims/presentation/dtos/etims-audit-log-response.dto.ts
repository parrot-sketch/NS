import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EtimsAuditLogResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'uuid' })
  invoiceId!: string;

  @ApiProperty({
    enum: ['SUBMIT', 'RETRY', 'STATUS_CHECK', 'VALIDATE', 'ERROR'],
    example: 'SUBMIT',
  })
  action!: string;

  @ApiProperty({
    enum: ['SUCCESS', 'FAILED', 'PENDING'],
    example: 'SUCCESS',
  })
  status!: string;

  @ApiPropertyOptional()
  requestPayload?: any;

  @ApiPropertyOptional()
  responsePayload?: any;

  @ApiPropertyOptional({ example: 'Invalid customer tax ID' })
  errorMessage?: string | null;

  @ApiPropertyOptional({ example: 'ETIMS_001' })
  errorCode?: string | null;

  @ApiPropertyOptional({ example: 1250 })
  duration?: number | null;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt!: Date;
}

