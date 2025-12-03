import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class DashboardQueryDto {
  @ApiPropertyOptional({
    description:
      'Filter dashboard data by location ID. If not provided, shows aggregated data across all locations.',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  locationId?: string;
}
