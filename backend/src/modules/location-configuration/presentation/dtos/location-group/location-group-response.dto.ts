import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocationGroupType } from '@prisma/client';

export class LocationGroupResponseDto {
  @ApiProperty({ description: 'Group ID' })
  id!: string;

  @ApiProperty({ description: 'Group name' })
  name!: string;

  @ApiProperty({ description: 'Group code' })
  code!: string;

  @ApiPropertyOptional({ description: 'Group description' })
  description?: string;

  @ApiProperty({ description: 'Group type', enum: LocationGroupType })
  type!: LocationGroupType;

  @ApiPropertyOptional({ description: 'Parent group ID' })
  parentGroupId?: string;

  @ApiPropertyOptional({ description: 'Parent group name' })
  parentGroupName?: string;

  @ApiProperty({ description: 'Is group active' })
  isActive!: boolean;

  @ApiProperty({ description: 'Number of locations in group' })
  locationCount?: number;

  @ApiProperty({ description: 'Number of child groups' })
  childGroupCount?: number;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;
}
