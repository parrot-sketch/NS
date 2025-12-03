import {
  IsString,
  IsOptional,
  IsDateString,
  IsArray,
  ValidateNested,
  IsInt,
  Min,
  IsNumber,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePurchaseReceiveItemLotDto {
  @ApiProperty({
    description: 'Lot/Batch number for this lot',
    example: 'LOT-2024-001',
  })
  @IsString()
  lotNumber!: string;

  @ApiPropertyOptional({
    description: 'Expiry date for this lot (YYYY-MM-DD)',
    example: '2025-12-31',
  })
  @IsDateString()
  @IsOptional()
  expiryDate?: string;

  @ApiProperty({
    description: 'Quantity in this lot',
    example: 10,
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional({
    description: 'Manufacturer lot number',
    example: 'MFG-LOT-12345',
  })
  @IsString()
  @IsOptional()
  manufacturerLotNumber?: string;

  @ApiPropertyOptional({
    description: 'Serial numbers (array of serial numbers for serialized items)',
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  serialNumbers?: string[];
}

export class CreatePurchaseReceiveItemDto {
  // Option 1: Reference order item (when orderId is provided)
  @ApiPropertyOptional({
    description: 'Order Item ID (required if orderId is provided, from Purchase Order)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  orderItemId?: string;

  // Option 2: Direct product (when no orderId - direct receive)
  @ApiPropertyOptional({
    description: 'Product ID (required if orderId is not provided, for direct receives)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  productId?: string;

  @ApiProperty({
    description:
      'Quantity received (can be less than or equal to ordered quantity if orderId provided)',
    example: 10,
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantityReceived!: number;

  @ApiPropertyOptional({
    description:
      'Unit price for this item (optional, defaults to product unitPrice for direct receives)',
    example: 9.99,
  })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  unitPrice?: number;

  @ApiPropertyOptional({
    description:
      'Unit cost actually paid for this item. When provided it overrides unitPrice for inventory valuation.',
    example: 9.25,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  unitCost?: number;

  @ApiPropertyOptional({
    description: 'Shipping/freight costs for this item',
    example: 5.00,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  shippingCost?: number;

  @ApiPropertyOptional({
    description: 'Handling/processing costs for this item',
    example: 2.00,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  handlingCost?: number;

  @ApiPropertyOptional({
    description: 'Import duties/taxes for this item',
    example: 10.00,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  importDuty?: number;

  @ApiPropertyOptional({
    description: 'Other inventoriable costs (QC, sterilization, etc.)',
    example: 3.00,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  otherCosts?: number;

  @ApiPropertyOptional({
    description: 'Location ID for this item (defaults to receive locationId if not provided)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  locationId?: string;

  @ApiPropertyOptional({
    description: 'Lot/Batch information for this item (required for medical inventory)',
    type: [CreatePurchaseReceiveItemLotDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseReceiveItemLotDto)
  @IsOptional()
  lots?: CreatePurchaseReceiveItemLotDto[];
}

export class CreatePurchaseReceiveDto {
  @ApiPropertyOptional({
    description: 'Purchase Order ID (optional - omit for direct receives without PO)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  orderId?: string;

  @ApiProperty({
    description: 'Location ID where goods are being received',
    example: 'uuid',
  })
  @IsString()
  locationId!: string;

  @ApiPropertyOptional({
    description: 'Receive date',
    example: '2024-01-15',
  })
  @IsDateString()
  @IsOptional()
  receiveDate?: string;

  @ApiProperty({
    description: 'Receive items',
    type: [CreatePurchaseReceiveItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseReceiveItemDto)
  items!: CreatePurchaseReceiveItemDto[];

  @ApiPropertyOptional({ description: 'Notes/Remarks' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  notes?: string;
}
