import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocationType } from '@prisma/client';

export class LocationTemplateResponseDto {
  @ApiProperty({ description: 'Template ID' })
  id!: string;

  @ApiProperty({ description: 'Template name' })
  name!: string;

  @ApiPropertyOptional({ description: 'Template description' })
  description?: string;

  @ApiProperty({ description: 'Location type', enum: LocationType })
  locationType!: LocationType;

  @ApiPropertyOptional({ description: 'Default name prefix' })
  defaultNamePrefix?: string;

  @ApiPropertyOptional({ description: 'Default code prefix' })
  defaultCodePrefix?: string;

  @ApiPropertyOptional({ description: 'Default description' })
  defaultDescription?: string;

  @ApiProperty({ description: 'Configuration defaults' })
  configuration!: Record<string, any>;

  @ApiProperty({ description: 'Include address fields' })
  includeAddress!: boolean;

  @ApiProperty({ description: 'Include contact fields' })
  includeContact!: boolean;

  @ApiProperty({ description: 'Include temperature control' })
  includeTemperatureControl!: boolean;

  @ApiProperty({ description: 'Is template active' })
  isActive!: boolean;

  @ApiProperty({ description: 'Is system template' })
  isSystem!: boolean;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;
}
