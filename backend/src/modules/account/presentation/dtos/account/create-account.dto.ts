import { IsEnum, IsOptional, IsString, IsBoolean, MaxLength, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AccountType } from '@prisma/client';

export class CreateAccountDto {
  @ApiProperty({ description: 'Account code (must be unique)', example: '4000' })
  @IsString()
  @MaxLength(20)
  @Matches(/^[0-9A-Z_-]+$/, {
    message: 'Code must be alphanumeric uppercase with optional dashes/underscores',
  })
  code!: string;

  @ApiProperty({ description: 'Account name', example: 'Sales Revenue' })
  @IsString()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ description: 'Account type', enum: AccountType, example: AccountType.REVENUE })
  @IsEnum(AccountType)
  type!: AccountType;

  @ApiPropertyOptional({ description: 'Parent account ID (for hierarchy)' })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({ description: 'Account description' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: 'Whether the account is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
