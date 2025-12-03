import {
  IsString,
  IsOptional,
  IsDateString,
  IsEnum,
  IsNumber,
  Min,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ExpenseCategory, ExpenseStatus } from '@prisma/client';

export class CreateExpenseDto {
  @ApiProperty({ description: 'Expense account ID (must be EXPENSE type)', example: 'uuid' })
  @IsString()
  accountId!: string;

  @ApiProperty({ description: 'Expense category', enum: ExpenseCategory })
  @IsEnum(ExpenseCategory)
  category!: ExpenseCategory;

  @ApiProperty({ description: 'Expense amount', example: 150.0, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  amount!: number;

  @ApiProperty({ description: 'Expense date', example: '2024-01-15' })
  @IsDateString()
  expenseDate!: string;

  @ApiPropertyOptional({
    description: 'Location ID (for location-based expenses)',
    example: 'uuid',
  })
  @IsString()
  @IsOptional()
  locationId?: string;

  @ApiPropertyOptional({ description: 'Vendor/Supplier ID', example: 'uuid' })
  @IsString()
  @IsOptional()
  vendorId?: string;

  @ApiPropertyOptional({ description: 'Bill ID (if expense is linked to a bill)', example: 'uuid' })
  @IsString()
  @IsOptional()
  billId?: string;

  @ApiPropertyOptional({ description: 'Expense description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Expense status', enum: ExpenseStatus, default: 'PENDING' })
  @IsEnum(ExpenseStatus)
  @IsOptional()
  status?: ExpenseStatus;

  @ApiPropertyOptional({ description: 'Notes' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ description: 'Has approval (if approval required)' })
  @IsOptional()
  @IsBoolean()
  hasApproval?: boolean;
}
