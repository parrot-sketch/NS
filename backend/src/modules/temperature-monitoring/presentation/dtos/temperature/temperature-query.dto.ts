import { ApiPropertyOptional } from '@nestjs/swagger';
import { TemperatureSource } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsISO8601, IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class TemperatureQueryDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', example: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 50;

  @ApiPropertyOptional({ description: 'Filter by location ID' })
  @IsUUID()
  @IsOptional()
  locationId?: string;

  @ApiPropertyOptional({ description: 'Filter by source', enum: TemperatureSource })
  @IsEnum(TemperatureSource)
  @IsOptional()
  source?: TemperatureSource;

  @ApiPropertyOptional({ description: 'Recorded at >= date (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Recorded at <= date (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  dateTo?: string;
}
