import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TemperatureSource, TemperatureUnit } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsISO8601, IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateTemperatureReadingDto {
  @ApiProperty({ description: 'Location ID' })
  @IsUUID()
  locationId!: string;

  @ApiProperty({ description: 'Temperature value', example: 4.5 })
  @Type(() => Number)
  @IsNumber()
  temperature!: number;

  @ApiPropertyOptional({
    description: 'Temperature unit',
    enum: TemperatureUnit,
    default: TemperatureUnit.CELSIUS,
  })
  @IsEnum(TemperatureUnit)
  @IsOptional()
  unit?: TemperatureUnit = TemperatureUnit.CELSIUS;

  @ApiPropertyOptional({ description: 'Humidity percentage', example: 55.2 })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  humidity?: number;

  @ApiPropertyOptional({
    description: 'Recorded at timestamp (ISO 8601)',
    example: '2024-05-02T10:00:00Z',
  })
  @IsISO8601()
  @IsOptional()
  recordedAt?: string;

  @ApiPropertyOptional({
    description: 'Reading source',
    enum: TemperatureSource,
    default: TemperatureSource.MANUAL,
  })
  @IsEnum(TemperatureSource)
  @IsOptional()
  source?: TemperatureSource = TemperatureSource.MANUAL;

  @ApiPropertyOptional({ description: 'Notes or metadata' })
  @IsString()
  @IsOptional()
  notes?: string;
}
