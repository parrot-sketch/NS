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
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DispatchStatus } from '@prisma/client';

export class CreateDispatchItemDto {
  @ApiProperty({ description: 'Product ID', example: 'uuid' })
  @IsString()
  productId!: string;

  @ApiProperty({ description: 'Quantity to dispatch', example: 10, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiProperty({ description: 'Unit price', example: 25.99, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitPrice!: number;

  @ApiPropertyOptional({
    description: 'Location ID for this item (if different from source location)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  locationId?: string;

  @ApiPropertyOptional({ description: 'Item description' })
  @IsString()
  @IsOptional()
  description?: string;
}

export class CreateDispatchDto {
  @ApiProperty({ description: 'Sales Order ID', example: 'uuid' })
  @IsString()
  salesOrderId!: string;

  @ApiProperty({
    description: 'Source location ID (where items are dispatched from)',
    example: 'uuid',
  })
  @IsString()
  sourceLocationId!: string;

  @ApiPropertyOptional({ description: 'Dispatch status', enum: DispatchStatus })
  @IsEnum(DispatchStatus)
  @IsOptional()
  status?: DispatchStatus;

  @ApiPropertyOptional({ description: 'Dispatch date', example: '2024-01-15' })
  @IsDateString()
  @IsOptional()
  dispatchDate?: string;

  @ApiPropertyOptional({ description: 'Shipped date', example: '2024-01-16' })
  @IsDateString()
  @IsOptional()
  shippedDate?: string;

  @ApiPropertyOptional({ description: 'Delivered date', example: '2024-01-17' })
  @IsDateString()
  @IsOptional()
  deliveredDate?: string;

  @ApiPropertyOptional({ description: 'Carrier name', example: 'FedEx' })
  @IsString()
  @IsOptional()
  carrier?: string;

  @ApiPropertyOptional({ description: 'Tracking number', example: '1Z999AA10123456784' })
  @IsString()
  @IsOptional()
  trackingNumber?: string;

  @ApiPropertyOptional({ description: 'Shipping method', example: 'Standard' })
  @IsString()
  @IsOptional()
  shippingMethod?: string;

  @ApiPropertyOptional({ description: 'Shipping cost', example: 15.99, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsOptional()
  shippingCost?: number;

  @ApiPropertyOptional({ description: 'Delivery address (JSON object)' })
  @IsObject()
  @IsOptional()
  deliveryAddress?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Delivery contact person name' })
  @IsString()
  @IsOptional()
  deliveryContact?: string;

  @ApiPropertyOptional({ description: 'Delivery phone number' })
  @IsString()
  @IsOptional()
  deliveryPhone?: string;

  @ApiProperty({ description: 'Dispatch items', type: [CreateDispatchItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDispatchItemDto)
  items!: CreateDispatchItemDto[];

  @ApiPropertyOptional({ description: 'Notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ description: 'Internal notes' })
  @IsString()
  @IsOptional()
  internalNotes?: string;
}
