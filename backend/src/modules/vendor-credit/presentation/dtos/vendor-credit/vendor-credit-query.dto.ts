import { IsOptional, IsString, IsEnum, IsInt, Min, Max, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { VendorCreditStatus, VendorCreditType } from '@prisma/client';

export class VendorCreditQueryDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1, minimum: 1, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Items per page',
    example: 20,
    minimum: 1,
    maximum: 100,
    default: 20,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 20;

  @ApiPropertyOptional({
    description: 'Search term (credit number, vendor name)',
    example: 'VC-2025',
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by status', enum: VendorCreditStatus })
  @IsEnum(VendorCreditStatus)
  @IsOptional()
  status?: VendorCreditStatus;

  @ApiPropertyOptional({ description: 'Filter by credit type', enum: VendorCreditType })
  @IsEnum(VendorCreditType)
  @IsOptional()
  type?: VendorCreditType;

  @ApiPropertyOptional({ description: 'Filter by supplier ID', example: 'uuid' })
  @IsString()
  @IsOptional()
  supplierId?: string;

  @ApiPropertyOptional({ description: 'Filter by bill ID', example: 'uuid' })
  @IsString()
  @IsOptional()
  billId?: string;

  @ApiPropertyOptional({ description: 'Filter by order ID', example: 'uuid' })
  @IsString()
  @IsOptional()
  orderId?: string;

  @ApiPropertyOptional({ description: 'Filter by location ID', example: 'uuid' })
  @IsString()
  @IsOptional()
  locationId?: string;

  @ApiPropertyOptional({ description: 'Credit date from (YYYY-MM-DD)' })
  @IsDateString()
  @IsOptional()
  creditDateFrom?: string;

  @ApiPropertyOptional({ description: 'Credit date to (YYYY-MM-DD)' })
  @IsDateString()
  @IsOptional()
  creditDateTo?: string;

  @ApiPropertyOptional({ description: 'Sort by field', example: 'creditDate', default: 'creditDate' })
  @IsString()
  @IsOptional()
  sortBy?: string = 'creditDate';

  @ApiPropertyOptional({ description: 'Sort order', enum: ['asc', 'desc'], default: 'desc' })
  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}



