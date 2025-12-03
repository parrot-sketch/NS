import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLocationConfigurationDto {
  @ApiProperty({ description: 'Location ID', example: 'uuid' })
  @IsString()
  locationId!: string;

  @ApiPropertyOptional({ description: 'Allow negative stock', default: false })
  @IsOptional()
  @IsBoolean()
  allowNegativeStock?: boolean;

  @ApiPropertyOptional({ description: 'Require approval for adjustments', default: false })
  @IsOptional()
  @IsBoolean()
  requireApprovalForAdjustments?: boolean;

  @ApiPropertyOptional({ description: 'Enable auto reorder', default: false })
  @IsOptional()
  @IsBoolean()
  autoReorderEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Reorder threshold', example: 10.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  reorderThreshold?: number;

  @ApiPropertyOptional({ description: 'Requires temperature control', default: false })
  @IsOptional()
  @IsBoolean()
  requiresTemperatureControl?: boolean;

  @ApiPropertyOptional({ description: 'Minimum temperature (°C)', example: 2.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  temperatureRangeMin?: number;

  @ApiPropertyOptional({ description: 'Maximum temperature (°C)', example: 8.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  temperatureRangeMax?: number;

  @ApiPropertyOptional({ description: 'Requires humidity control', default: false })
  @IsOptional()
  @IsBoolean()
  requiresHumidityControl?: boolean;

  @ApiPropertyOptional({ description: 'Minimum humidity (%)', example: 30.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  humidityRangeMin?: number;

  @ApiPropertyOptional({ description: 'Maximum humidity (%)', example: 70.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  humidityRangeMax?: number;

  @ApiPropertyOptional({ description: 'Requires access code', default: false })
  @IsOptional()
  @IsBoolean()
  requiresAccessCode?: boolean;

  @ApiPropertyOptional({ description: 'Access code' })
  @IsOptional()
  @IsString()
  accessCode?: string;

  @ApiPropertyOptional({ description: 'Enable reporting', default: true })
  @IsOptional()
  @IsBoolean()
  reportingEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable analytics', default: true })
  @IsOptional()
  @IsBoolean()
  analyticsEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Custom fields (JSON)' })
  @IsOptional()
  customFields?: Record<string, any>;
}
