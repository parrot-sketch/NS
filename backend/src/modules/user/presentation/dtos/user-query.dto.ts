import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsBoolean, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole } from '@prisma/client';

export class UserQueryDto {
  @ApiProperty({
    example: 1,
    description: 'Page number',
    required: false,
    default: 1,
  })
  @Type(() => Number)
  @IsInt({ message: 'Page must be an integer' })
  @Min(1, { message: 'Page must be at least 1' })
  @IsOptional()
  page?: number = 1;

  @ApiProperty({
    example: 20,
    description: 'Number of items per page',
    required: false,
    default: 20,
  })
  @Type(() => Number)
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(100, { message: 'Limit cannot exceed 100' })
  @IsOptional()
  limit?: number = 20;

  @ApiProperty({
    example: 'john',
    description: 'Search term (searches email, firstName, lastName)',
    required: false,
  })
  @IsString({ message: 'Search must be a string' })
  @IsOptional()
  search?: string;

  @ApiProperty({
    example: 'ADMIN',
    description: 'Filter by role',
    enum: UserRole,
    required: false,
  })
  @IsEnum(UserRole, { message: 'Invalid user role' })
  @IsOptional()
  role?: UserRole;

  @ApiProperty({
    example: 'Inventory',
    description: 'Filter by department',
    required: false,
  })
  @IsString({ message: 'Department must be a string' })
  @IsOptional()
  department?: string;

  @ApiProperty({
    example: true,
    description: 'Filter by active status',
    required: false,
  })
  @Type(() => Boolean)
  @IsBoolean({ message: 'isActive must be a boolean' })
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    example: 'email',
    description: 'Sort field (email, firstName, lastName, role, createdAt)',
    required: false,
    default: 'createdAt',
  })
  @IsString({ message: 'Sort field must be a string' })
  @IsOptional()
  sortBy?: string = 'createdAt';

  @ApiProperty({
    example: 'desc',
    description: 'Sort order',
    enum: ['asc', 'desc'],
    required: false,
    default: 'desc',
  })
  @IsString({ message: 'Sort order must be a string' })
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}
