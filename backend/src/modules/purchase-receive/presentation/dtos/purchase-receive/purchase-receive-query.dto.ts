import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsInt, Min, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';
import { ReceiveStatus } from '@prisma/client';

export class PurchaseReceiveQueryDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', example: 20, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 20;

  @ApiPropertyOptional({ description: 'Search by receive number or order number' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ enum: ReceiveStatus, description: 'Filter by status' })
  @IsEnum(ReceiveStatus)
  @IsOptional()
  status?: ReceiveStatus;

  @ApiPropertyOptional({ description: 'Filter by order ID' })
  @IsString()
  @IsOptional()
  orderId?: string;

  @ApiPropertyOptional({ description: 'Filter by receive date (from)' })
  @IsDateString()
  @IsOptional()
  receiveDateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter by receive date (to)' })
  @IsDateString()
  @IsOptional()
  receiveDateTo?: string;

  @ApiPropertyOptional({ description: 'Sort by field', example: 'receiveDate' })
  @IsString()
  @IsOptional()
  sortBy?: string = 'receiveDate';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], description: 'Sort order' })
  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}
