import {
  IsString,
  IsOptional,
  IsDateString,
  IsArray,
  ValidateNested,
  IsInt,
  Min,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateInventoryAdjustmentItemDto {
  @ApiProperty({ description: 'Product ID', example: 'uuid' })
  @IsString()
  productId!: string;

  @ApiProperty({ description: 'Location ID for this adjustment', example: 'uuid' })
  @IsString()
  locationId!: string;

  @ApiProperty({ description: 'Quantity before adjustment', example: 100 })
  @Type(() => Number)
  @IsInt()
  quantityBefore!: number;

  @ApiProperty({ description: 'Quantity after adjustment', example: 120 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  quantityAfter!: number;

  @ApiPropertyOptional({ description: 'Reason for adjustment' })
  @IsString()
  @IsOptional()
  reason?: string;
}

export class CreateInventoryAdjustmentDto {
  @ApiPropertyOptional({ description: 'Adjustment date', example: '2024-01-15' })
  @IsDateString()
  @IsOptional()
  adjustmentDate?: string;

  @ApiPropertyOptional({ description: 'General reason for adjustment' })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({ description: 'Notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ description: 'Adjustment items', type: [CreateInventoryAdjustmentItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInventoryAdjustmentItemDto)
  items!: CreateInventoryAdjustmentItemDto[];

  @ApiPropertyOptional({ description: 'Approval code (if location requires approval)' })
  @IsString()
  @IsOptional()
  approvalCode?: string;

  @ApiPropertyOptional({ description: 'Has approval (if location requires approval)' })
  @IsOptional()
  @IsBoolean()
  hasApproval?: boolean;
}
