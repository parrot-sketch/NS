import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EtimsStatusResponseDto {
  @ApiProperty({ example: 'uuid' })
  invoiceId!: string;

  @ApiProperty({ example: 'INV-2024-001' })
  invoiceNumber!: string;

  @ApiProperty({
    enum: ['PENDING', 'SUBMITTED', 'VALIDATED', 'FAILED', 'RETRYING'],
    example: 'VALIDATED',
  })
  etimsStatus!: string;

  @ApiPropertyOptional({ example: 'ETIMS-2024-001234' })
  etimsInvoiceId?: string | null;

  @ApiPropertyOptional({ example: 'QR-CODE-DATA' })
  etimsQrCode?: string | null;

  @ApiPropertyOptional({ example: '2024-01-15T10:30:00.000Z' })
  etimsSubmittedAt?: Date | null;

  @ApiPropertyOptional({ example: '2024-01-15T10:31:00.000Z' })
  etimsValidatedAt?: Date | null;

  @ApiPropertyOptional({ example: 'Invalid customer tax ID' })
  etimsErrorMessage?: string | null;

  @ApiProperty({ example: 0 })
  etimsRetryCount!: number;
}

