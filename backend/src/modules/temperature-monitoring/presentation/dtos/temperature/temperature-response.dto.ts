import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TemperatureSource, TemperatureUnit } from '@prisma/client';

export class TemperatureReadingResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  locationId!: string;

  @ApiProperty()
  locationName!: string;

  @ApiProperty()
  recordedAt!: Date;

  @ApiProperty({ description: 'Temperature value' })
  temperature!: number;

  @ApiProperty({ enum: TemperatureUnit })
  unit!: TemperatureUnit;

  @ApiPropertyOptional({ description: 'Relative humidity' })
  humidity?: number | null;

  @ApiProperty({ enum: TemperatureSource })
  source!: TemperatureSource;

  @ApiPropertyOptional()
  notes?: string | null;

  @ApiProperty()
  createdAt!: Date;
}

export class TemperatureReadingListResponseDto {
  @ApiProperty({ type: [TemperatureReadingResponseDto] })
  items!: TemperatureReadingResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
