import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VendorCreditStatus, VendorCreditType } from '@prisma/client';

export class VendorCreditItemResponseDto {
  @ApiProperty({ description: 'Vendor credit item ID' })
  id!: string;

  @ApiProperty({ description: 'Product ID' })
  productId!: string;

  @ApiProperty({ description: 'Product name' })
  productName!: string;

  @ApiPropertyOptional({ description: 'Location ID for this line' })
  locationId?: string;

  @ApiPropertyOptional({ description: 'Location name for this line' })
  locationName?: string;

  @ApiProperty({ description: 'Quantity credited/returned' })
  quantity!: number;

  @ApiProperty({ description: 'Unit price' })
  unitPrice!: number;

  @ApiProperty({ description: 'Line amount' })
  amount!: number;

  @ApiPropertyOptional({ description: 'Line-level reason/notes' })
  reason?: string;

  @ApiProperty({ description: 'Created at timestamp' })
  createdAt!: Date;
}

export class VendorCreditResponseDto {
  @ApiProperty({ description: 'Vendor credit ID' })
  id!: string;

  @ApiProperty({ description: 'Vendor credit number' })
  creditNumber!: string;

  @ApiProperty({ description: 'Supplier ID' })
  supplierId!: string;

  @ApiProperty({ description: 'Supplier name' })
  supplierName!: string;

  @ApiPropertyOptional({ description: 'Related bill ID' })
  billId?: string;

  @ApiPropertyOptional({ description: 'Related bill number' })
  billNumber?: string;

  @ApiPropertyOptional({ description: 'Related purchase order ID' })
  orderId?: string;

  @ApiPropertyOptional({ description: 'Related purchase order number' })
  orderNumber?: string;

  @ApiPropertyOptional({ description: 'Default location ID for this credit' })
  locationId?: string;

  @ApiPropertyOptional({ description: 'Default location name for this credit' })
  locationName?: string;

  @ApiProperty({ description: 'Credit type', enum: VendorCreditType })
  type!: VendorCreditType;

  @ApiProperty({ description: 'Credit status', enum: VendorCreditStatus })
  status!: VendorCreditStatus;

  @ApiProperty({ description: 'Credit date' })
  creditDate!: Date;

  @ApiPropertyOptional({ description: 'High-level reason for the credit' })
  reason?: string;

  @ApiProperty({ description: 'Subtotal before tax/adjustments' })
  subtotal!: number;

  @ApiPropertyOptional({ description: 'Tax amount' })
  taxAmount?: number;

  @ApiProperty({ description: 'Total credit amount' })
  totalAmount!: number;

  @ApiProperty({ description: 'Amount already applied to bills' })
  appliedAmount!: number;

  @ApiPropertyOptional({ description: 'Header notes' })
  notes?: string;

  @ApiProperty({ description: 'Created by user ID' })
  createdById!: string;

  @ApiPropertyOptional({ description: 'Created by user display name' })
  createdByName?: string;

  @ApiProperty({ description: 'Created at timestamp' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at timestamp' })
  updatedAt!: Date;

  @ApiProperty({ description: 'Vendor credit line items', type: [VendorCreditItemResponseDto] })
  items!: VendorCreditItemResponseDto[];
}

export class VendorCreditListResponseDto {
  @ApiProperty({ description: 'List of vendor credits', type: [VendorCreditResponseDto] })
  items!: VendorCreditResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;

  @ApiProperty({ description: 'Current page' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages!: number;
}



