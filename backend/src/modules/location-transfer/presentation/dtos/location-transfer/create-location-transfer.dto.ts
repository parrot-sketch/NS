import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsInt,
  Min,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLocationTransferItemDto {
  @ApiProperty({ description: 'Product ID', example: 'uuid' })
  @IsString()
  productId!: string;

  @ApiProperty({ description: 'Quantity to transfer', example: 10, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional({ description: 'Item notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({
    description: 'Lot items (if lot-level tracking is required)',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        lotId: { type: 'string' },
        quantity: { type: 'number' },
      },
    },
  })
  @IsArray()
  @IsOptional()
  lots?: Array<{
    lotId: string;
    quantity: number;
  }>;
}

export class CreateLocationTransferDto {
  @ApiProperty({
    description: 'Source location ID (where items are transferred from)',
    example: 'uuid',
  })
  @IsString()
  sourceLocationId!: string;

  @ApiProperty({
    description: 'Destination location ID (where items are transferred to)',
    example: 'uuid',
  })
  @IsString()
  destinationLocationId!: string;

  @ApiProperty({ description: 'Transfer items', type: [CreateLocationTransferItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateLocationTransferItemDto)
  items!: CreateLocationTransferItemDto[];

  @ApiPropertyOptional({
    description: 'Whether this transfer requires approval',
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  requiresApproval?: boolean;

  @ApiPropertyOptional({ description: 'Reason for transfer request' })
  @IsString()
  @IsOptional()
  requestReason?: string;

  @ApiPropertyOptional({ description: 'Request notes' })
  @IsString()
  @IsOptional()
  requestNotes?: string;

  @ApiPropertyOptional({ description: 'Tracking number (if known)' })
  @IsString()
  @IsOptional()
  trackingNumber?: string;

  @ApiPropertyOptional({ description: 'Carrier name' })
  @IsString()
  @IsOptional()
  carrier?: string;

  @ApiPropertyOptional({ description: 'Estimated arrival date (ISO string)' })
  @IsString()
  @IsOptional()
  estimatedArrival?: string;

  @ApiPropertyOptional({ description: 'Internal notes' })
  @IsString()
  @IsOptional()
  internalNotes?: string;
}









