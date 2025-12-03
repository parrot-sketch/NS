import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEnum, IsBoolean, IsOptional, IsObject } from 'class-validator';
import { LocationType } from '@prisma/client';

export class CreateLocationTemplateDto {
  @ApiProperty({ description: 'Template name', example: 'Standard Warehouse' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ description: 'Template description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Location type', enum: LocationType })
  @IsEnum(LocationType)
  locationType!: LocationType;

  @ApiPropertyOptional({ description: 'Default name prefix', example: 'Warehouse' })
  @IsOptional()
  @IsString()
  defaultNamePrefix?: string;

  @ApiPropertyOptional({ description: 'Default code prefix', example: 'WH' })
  @IsOptional()
  @IsString()
  defaultCodePrefix?: string;

  @ApiPropertyOptional({ description: 'Default description' })
  @IsOptional()
  @IsString()
  defaultDescription?: string;

  @ApiProperty({ description: 'Configuration defaults (JSON)', type: 'object' })
  @IsObject()
  configuration!: Record<string, any>;

  @ApiPropertyOptional({ description: 'Include address fields', default: true })
  @IsOptional()
  @IsBoolean()
  includeAddress?: boolean;

  @ApiPropertyOptional({ description: 'Include contact fields', default: true })
  @IsOptional()
  @IsBoolean()
  includeContact?: boolean;

  @ApiPropertyOptional({ description: 'Include temperature control', default: false })
  @IsOptional()
  @IsBoolean()
  includeTemperatureControl?: boolean;

  @ApiPropertyOptional({ description: 'Is template active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
