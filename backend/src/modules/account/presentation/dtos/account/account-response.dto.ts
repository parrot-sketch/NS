import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AccountType } from '@prisma/client';

export class AccountResponseDto {
  @ApiProperty({ description: 'Account ID' })
  id!: string;

  @ApiProperty({ description: 'Account code', example: '4000' })
  code!: string;

  @ApiProperty({ description: 'Account name', example: 'Sales Revenue' })
  name!: string;

  @ApiProperty({ description: 'Account type', enum: AccountType })
  type!: AccountType;

  @ApiPropertyOptional({ description: 'Parent account ID' })
  parentId?: string | null;

  @ApiPropertyOptional({ description: 'Parent account details' })
  parent?: AccountResponseDto | null;

  @ApiPropertyOptional({ description: 'Account description' })
  description?: string | null;

  @ApiProperty({ description: 'Whether the account is active' })
  isActive!: boolean;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt!: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt!: Date;
}

export class AccountListResponseDto {
  @ApiProperty({ type: [AccountResponseDto], description: 'List of accounts' })
  items!: AccountResponseDto[];

  @ApiProperty({ description: 'Total number of accounts' })
  total!: number;

  @ApiProperty({ description: 'Current page number' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages!: number;
}
