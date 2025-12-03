import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class InventoryAdjustmentItemResponseDto {
  @ApiProperty({ description: 'Adjustment item ID' })
  id!: string;

  @ApiProperty({ description: 'Product ID' })
  productId!: string;

  @ApiProperty({ description: 'Product name' })
  productName!: string;

  @ApiProperty({ description: 'Product SKU' })
  productSku!: string;

  @ApiProperty({ description: 'Location ID' })
  locationId!: string;

  @ApiProperty({ description: 'Location name' })
  locationName!: string;

  @ApiProperty({ description: 'Quantity before adjustment' })
  quantityBefore!: number;

  @ApiProperty({ description: 'Quantity after adjustment' })
  quantityAfter!: number;

  @ApiProperty({ description: 'Quantity change (can be positive or negative)' })
  quantityChange!: number;

  @ApiPropertyOptional({ description: 'Reason for adjustment' })
  reason?: string;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;
}

export class InventoryAdjustmentResponseDto {
  @ApiProperty({ description: 'Adjustment ID' })
  id!: string;

  @ApiProperty({ description: 'Adjustment number' })
  adjustmentNumber!: string;

  @ApiProperty({ description: 'Adjustment date' })
  adjustmentDate!: Date;

  @ApiPropertyOptional({ description: 'Reason for adjustment' })
  reason?: string;

  @ApiPropertyOptional({ description: 'Notes' })
  notes?: string;

  @ApiProperty({ description: 'Created by user ID' })
  createdById!: string;

  @ApiProperty({ description: 'Created by user name' })
  createdByName!: string;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;

  @ApiProperty({ description: 'Adjustment items', type: [InventoryAdjustmentItemResponseDto] })
  items!: InventoryAdjustmentItemResponseDto[];
}

export class InventoryAdjustmentListResponseDto {
  @ApiProperty({ description: 'List of adjustments', type: [InventoryAdjustmentResponseDto] })
  items!: InventoryAdjustmentResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;

  @ApiProperty({ description: 'Current page' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages!: number;
}
