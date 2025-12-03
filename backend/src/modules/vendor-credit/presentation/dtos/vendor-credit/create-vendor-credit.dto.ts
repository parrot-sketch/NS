import {
  IsString,
  IsOptional,
  IsDateString,
  IsArray,
  ValidateNested,
  IsInt,
  Min,
  IsNumber,
  IsEnum,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VendorCreditType } from '@prisma/client';

export class CreateVendorCreditItemDto {
  @ApiProperty({ description: 'Product ID', example: 'uuid' })
  @IsString()
  productId!: string;

  @ApiProperty({ description: 'Quantity to credit/return', example: 5, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiProperty({ description: 'Unit price for this line', example: 25.99, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitPrice!: number;

  @ApiPropertyOptional({
    description: 'Optional location override for this line (if different from header location)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  locationId?: string;

  @ApiPropertyOptional({
    description: 'Optional link to purchase receive item (for traceability)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  receiveItemId?: string;

  @ApiPropertyOptional({
    description: 'Optional link to purchase order item (for traceability)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  orderItemId?: string;

  @ApiPropertyOptional({ description: 'Line-level reason/notes' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  reason?: string;
}

export class CreateVendorCreditDto {
  @ApiProperty({ description: 'Supplier/Vendor ID', example: 'uuid' })
  @IsString()
  supplierId!: string;

  @ApiPropertyOptional({
    description: 'Related Bill ID (if credit is for a specific bill)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  billId?: string;

  @ApiPropertyOptional({
    description: 'Related Purchase Order ID (for context only)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  orderId?: string;

  @ApiPropertyOptional({
    description: 'Default location for inventory-return credits',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  locationId?: string;

  @ApiPropertyOptional({
    description: 'Vendor credit number (auto-generated if not provided)',
    example: 'VC-2025-0001',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  creditNumber?: string;

  @ApiPropertyOptional({ description: 'Credit date', example: '2025-11-19' })
  @IsDateString()
  @IsOptional()
  creditDate?: string;

  @ApiPropertyOptional({
    description: 'Type of credit (inventory return or price adjustment)',
    enum: VendorCreditType,
    default: VendorCreditType.INVENTORY_RETURN,
  })
  @IsEnum(VendorCreditType)
  @IsOptional()
  type?: VendorCreditType;

  @ApiPropertyOptional({ description: 'High-level reason for the credit' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  reason?: string;

  @ApiProperty({
    description: 'Items being credited/returned',
    type: [CreateVendorCreditItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateVendorCreditItemDto)
  items!: CreateVendorCreditItemDto[];

  @ApiPropertyOptional({ description: 'Header notes' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  notes?: string;
}



