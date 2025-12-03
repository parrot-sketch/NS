import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InvoiceStatus } from '@prisma/client';

export class InvoiceItemResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'uuid' })
  productId!: string;

  @ApiPropertyOptional()
  product?: {
    id: string;
    name: string;
    sku: string;
    unitPrice: number;
  } | null;

  @ApiProperty({ example: 10 })
  quantity!: number;

  @ApiProperty({ example: 25.99 })
  unitPrice!: number;

  @ApiPropertyOptional({ example: 0 })
  discount?: number | null;

  @ApiPropertyOptional({ example: 8.5 })
  taxRate?: number | null;

  @ApiProperty({ example: 259.9 })
  amount!: number;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty()
  createdAt!: Date;
}

export class InvoiceResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'INV-2024-001' })
  invoiceNumber!: string;

  @ApiProperty({ example: 'uuid' })
  customerId!: string;

  @ApiPropertyOptional()
  customer?: {
    id: string;
    displayName: string;
    companyName?: string | null;
    email?: string | null;
  } | null;

  @ApiPropertyOptional({ example: 'uuid' })
  salesOrderId?: string | null;

  @ApiPropertyOptional()
  salesOrder?: {
    id: string;
    orderNumber: string;
  } | null;

  @ApiPropertyOptional({ example: 'uuid' })
  locationId?: string | null;

  @ApiPropertyOptional({ example: 'Main Warehouse' })
  locationName?: string | null;

  @ApiProperty({ enum: InvoiceStatus })
  status!: InvoiceStatus;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  invoiceDate!: Date;

  @ApiPropertyOptional({ example: '2024-01-30T00:00:00.000Z' })
  dueDate?: Date | null;

  @ApiPropertyOptional()
  referenceNumber?: string | null;

  @ApiPropertyOptional({ example: 'Due on Receipt' })
  paymentTerms?: string | null;

  @ApiPropertyOptional()
  salesperson?: string | null;

  @ApiPropertyOptional()
  subject?: string | null;

  @ApiProperty({ example: false })
  taxExclusive!: boolean;

  @ApiProperty({ example: 1000.0 })
  subtotal!: number;

  @ApiPropertyOptional({ example: 0 })
  discount?: number | null;

  @ApiPropertyOptional({ example: 0 })
  shippingCharges?: number | null;

  @ApiPropertyOptional({ example: 0 })
  adjustment?: number | null;

  @ApiProperty({ example: 1000.0 })
  totalAmount!: number;

  @ApiProperty({ example: 0 })
  paidAmount!: number;

  @ApiPropertyOptional()
  notes?: string | null;

  @ApiPropertyOptional()
  customerNotes?: string | null;

  @ApiPropertyOptional()
  termsConditions?: string | null;

  @ApiProperty({ type: [InvoiceItemResponseDto] })
  items!: InvoiceItemResponseDto[];

  // ETIMS Integration Fields
  @ApiPropertyOptional({
    enum: ['PENDING', 'SUBMITTED', 'VALIDATED', 'FAILED', 'RETRYING'],
    example: 'PENDING',
  })
  etimsStatus?: string | null;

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

  @ApiPropertyOptional({ example: 0 })
  etimsRetryCount?: number;

  @ApiProperty()
  createdById!: string;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  updatedAt!: Date;
}

export class InvoiceListResponseDto {
  @ApiProperty({ type: [InvoiceResponseDto] })
  items!: InvoiceResponseDto[];

  @ApiProperty({ example: 100 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 5 })
  totalPages!: number;
}
