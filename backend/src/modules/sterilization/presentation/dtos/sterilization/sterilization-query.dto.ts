import { ApiPropertyOptional } from '@nestjs/swagger';
import { SterilizationMethod } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsISO8601, IsOptional, IsUUID, Min } from 'class-validator';

export class SterilizationQueryDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', example: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 20;

  @ApiPropertyOptional({ description: 'Filter by product ID' })
  @IsUUID()
  @IsOptional()
  productId?: string;

  @ApiPropertyOptional({ description: 'Filter by lot ID' })
  @IsUUID()
  @IsOptional()
  lotId?: string;

  @ApiPropertyOptional({ description: 'Filter by location ID' })
  @IsUUID()
  @IsOptional()
  locationId?: string;

  @ApiPropertyOptional({ description: 'Filter by sterilization method', enum: SterilizationMethod })
  @IsEnum(SterilizationMethod)
  @IsOptional()
  method?: SterilizationMethod;

  @ApiPropertyOptional({ description: 'Filter by sterilized date from (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter by sterilized date to (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateTo?: string;
}
