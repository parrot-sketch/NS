import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LocationConfigurationResponseDto {
  @ApiProperty({ description: 'Configuration ID' })
  id!: string;

  @ApiProperty({ description: 'Location ID' })
  locationId!: string;

  @ApiProperty({ description: 'Allow negative stock' })
  allowNegativeStock!: boolean;

  @ApiProperty({ description: 'Require approval for adjustments' })
  requireApprovalForAdjustments!: boolean;

  @ApiProperty({ description: 'Auto reorder enabled' })
  autoReorderEnabled!: boolean;

  @ApiPropertyOptional({ description: 'Reorder threshold' })
  reorderThreshold?: number;

  @ApiProperty({ description: 'Requires temperature control' })
  requiresTemperatureControl!: boolean;

  @ApiPropertyOptional({ description: 'Minimum temperature (°C)' })
  temperatureRangeMin?: number;

  @ApiPropertyOptional({ description: 'Maximum temperature (°C)' })
  temperatureRangeMax?: number;

  @ApiProperty({ description: 'Requires humidity control' })
  requiresHumidityControl!: boolean;

  @ApiPropertyOptional({ description: 'Minimum humidity (%)' })
  humidityRangeMin?: number;

  @ApiPropertyOptional({ description: 'Maximum humidity (%)' })
  humidityRangeMax?: number;

  @ApiProperty({ description: 'Requires access code' })
  requiresAccessCode!: boolean;

  @ApiPropertyOptional({ description: 'Access code' })
  accessCode?: string;

  @ApiProperty({ description: 'Reporting enabled' })
  reportingEnabled!: boolean;

  @ApiProperty({ description: 'Analytics enabled' })
  analyticsEnabled!: boolean;

  @ApiPropertyOptional({ description: 'Custom fields' })
  customFields?: Record<string, any>;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;
}
