import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BillStatus } from '@prisma/client';

export class BillItemResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'uuid' })
  productId!: string;

  @ApiProperty({ example: 'Product Name' })
  productName!: string;

  @ApiProperty({ example: 10 })
  quantity!: number;

  @ApiProperty({ example: 25.99 })
  unitPrice!: number;

  @ApiPropertyOptional({ example: 0 })
  discount?: number;

  @ApiPropertyOptional({ example: 8.5 })
  taxRate?: number;

  @ApiProperty({ example: 259.9 })
  amount!: number;

  @ApiPropertyOptional()
  description?: string;
}

export class BillResponseDto {
  @ApiProperty({ example: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'BILL-2024-001' })
  billNumber!: string;

  @ApiProperty({ example: 'uuid' })
  supplierId!: string;

  @ApiProperty({ example: 'Vendor Name' })
  supplierName!: string;

  @ApiPropertyOptional({ example: 'uuid' })
  orderId?: string;

  @ApiPropertyOptional({ example: 'PO-2024-001' })
  orderNumber?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  locationId?: string;

  @ApiPropertyOptional({ example: 'Main Warehouse' })
  locationName?: string;

  @ApiProperty({ enum: BillStatus })
  status!: BillStatus;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  billDate!: Date;

  @ApiPropertyOptional({ example: '2024-01-30T00:00:00.000Z' })
  dueDate?: Date;

  @ApiPropertyOptional({ example: 'Due on Receipt' })
  paymentTerms?: string;

  @ApiPropertyOptional()
  subject?: string;

  @ApiProperty({ example: false })
  taxExclusive!: boolean;

  @ApiProperty({ example: 1000.0 })
  subtotal!: number;

  @ApiPropertyOptional({ example: 0 })
  discount?: number;

  @ApiPropertyOptional({ example: 0 })
  adjustment?: number;

  @ApiProperty({ example: 1000.0 })
  totalAmount!: number;

  @ApiProperty({ example: 0 })
  paidAmount!: number;

  @ApiPropertyOptional()
  notes?: string;

  @ApiPropertyOptional()
  customerNotes?: string;

  @ApiPropertyOptional()
  termsConditions?: string;

  @ApiProperty({ type: [BillItemResponseDto] })
  items!: BillItemResponseDto[];

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-15T00:00:00.000Z' })
  updatedAt!: Date;
}

export class BillListResponseDto {
  @ApiProperty({ type: [BillResponseDto] })
  bills!: BillResponseDto[];

  @ApiProperty({ example: 100 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 5 })
  totalPages!: number;
}
