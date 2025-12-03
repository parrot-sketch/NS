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
  IsBoolean,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BillStatus } from '@prisma/client';

export class CreateBillItemDto {
  @ApiProperty({ description: 'Product ID', example: 'uuid' })
  @IsString()
  productId!: string;

  @ApiProperty({ description: 'Quantity', example: 10, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiProperty({ description: 'Unit price', example: 25.99, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitPrice!: number;

  @ApiPropertyOptional({ description: 'Discount amount', example: 0, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  discount?: number;

  @ApiPropertyOptional({
    description: 'Tax rate percentage',
    example: 8.5,
    minimum: 0,
    maximum: 100,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  taxRate?: number;

  @ApiPropertyOptional({ description: 'Item description' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  description?: string;
}

export class CreateBillDto {
  @ApiProperty({ description: 'Supplier/Vendor ID', example: 'uuid' })
  @IsString()
  supplierId!: string;

  @ApiPropertyOptional({
    description: 'Purchase Order ID (if bill is created from PO)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  orderId?: string;

  @ApiPropertyOptional({
    description: 'Location ID (for location-based reporting)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  locationId?: string;

  @ApiPropertyOptional({
    description: 'Bill number (auto-generated if not provided)',
    example: 'BILL-2024-001',
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  billNumber?: string;

  @ApiProperty({ description: 'Bill date', example: '2024-01-15' })
  @IsDateString()
  billDate!: string;

  @ApiPropertyOptional({ description: 'Due date', example: '2024-01-30' })
  @IsDateString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  dueDate?: string;

  @ApiPropertyOptional({ description: 'Payment terms', example: 'Due on Receipt' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  paymentTerms?: string;

  @ApiPropertyOptional({ description: 'Subject' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  subject?: string;

  @ApiPropertyOptional({ description: 'Tax exclusive flag', default: false })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  taxExclusive?: boolean;

  @ApiProperty({ description: 'Bill items', type: [CreateBillItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateBillItemDto)
  items!: CreateBillItemDto[];

  @ApiPropertyOptional({ description: 'Discount amount', example: 0, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  discount?: number;

  @ApiPropertyOptional({ description: 'Adjustment amount', example: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsOptional()
  adjustment?: number;

  @ApiPropertyOptional({ description: 'Notes/Remarks' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  notes?: string;

  @ApiPropertyOptional({ description: 'Customer notes (displayed on bill)' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  customerNotes?: string;

  @ApiPropertyOptional({ description: 'Terms and conditions' })
  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  termsConditions?: string;
}
