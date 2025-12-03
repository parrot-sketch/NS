import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class InvoicePaymentResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'INV-PAY-2024-001' })
  paymentNumber!: string;

  @ApiProperty({ example: 'uuid' })
  invoiceId!: string;

  @ApiProperty({ example: 1000.0 })
  amount!: number;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  paymentDate!: Date;

  @ApiProperty({ enum: PaymentMethod })
  paymentMethod!: PaymentMethod;

  @ApiPropertyOptional()
  referenceNumber?: string | null;

  @ApiPropertyOptional()
  notes?: string | null;

  @ApiProperty()
  createdById!: string;

  @ApiPropertyOptional()
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  updatedAt!: Date;
}

export class InvoicePaymentListResponseDto {
  @ApiProperty({ type: [InvoicePaymentResponseDto] })
  items!: InvoicePaymentResponseDto[];

  @ApiProperty({ example: 100 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 5 })
  totalPages!: number;
}

