import { ApiProperty } from '@nestjs/swagger';
import { LocationType } from '@prisma/client';

export class LocationResponseDto {
  @ApiProperty({ description: 'Location ID' })
  id: string;

  @ApiProperty({ description: 'Location name' })
  name: string;

  @ApiProperty({ description: 'Unique location code' })
  code: string;

  @ApiProperty({ description: 'Location type', enum: LocationType })
  type: LocationType;

  @ApiProperty({ description: 'Location description', required: false })
  description?: string;

  @ApiProperty({ description: 'Street address', required: false })
  address?: string;

  @ApiProperty({ description: 'City', required: false })
  city?: string;

  @ApiProperty({ description: 'State/Province', required: false })
  state?: string;

  @ApiProperty({ description: 'Country', required: false })
  country?: string;

  @ApiProperty({ description: 'ZIP/Postal code', required: false })
  zipCode?: string;

  @ApiProperty({ description: 'Contact person name', required: false })
  contactPerson?: string;

  @ApiProperty({ description: 'Phone number', required: false })
  phone?: string;

  @ApiProperty({ description: 'Email address', required: false })
  email?: string;

  @ApiProperty({ description: 'Is location active' })
  isActive: boolean;

  @ApiProperty({ description: 'Is this the default location' })
  isDefault: boolean;

  @ApiProperty({ description: 'Location group ID', required: false })
  groupId?: string;

  @ApiProperty({ description: 'Location group name', required: false })
  groupName?: string;

  @ApiProperty({ description: 'Template ID used to create location', required: false })
  templateId?: string;

  @ApiProperty({ description: 'Template name', required: false })
  templateName?: string;

  @ApiProperty({ description: 'Parent location ID', required: false })
  parentLocationId?: string;

  @ApiProperty({ description: 'Parent location name', required: false })
  parentLocationName?: string;

  @ApiProperty({ description: 'Custom metadata', required: false })
  metadata?: Record<string, any>;

  @ApiProperty({ description: 'Has configuration', required: false })
  hasConfiguration?: boolean;

  @ApiProperty({ description: 'Created at' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: Date;
}

export class LocationListResponseDto {
  @ApiProperty({ type: [LocationResponseDto], description: 'List of locations' })
  data: LocationResponseDto[];

  @ApiProperty({ description: 'Total number of locations' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}
