import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ExpenseStatus, ExpenseCategory } from '@prisma/client';

export class ExpenseResponseDto {
  @ApiProperty({ description: 'Expense ID' })
  id!: string;

  @ApiProperty({ description: 'Expense number' })
  expenseNumber!: string;

  @ApiPropertyOptional({ description: 'Location ID' })
  locationId?: string;

  @ApiPropertyOptional({ description: 'Location name' })
  locationName?: string;

  @ApiProperty({ description: 'Account ID' })
  accountId!: string;

  @ApiProperty({ description: 'Account code' })
  accountCode!: string;

  @ApiProperty({ description: 'Account name' })
  accountName!: string;

  @ApiProperty({ description: 'Expense category', enum: ExpenseCategory })
  category!: ExpenseCategory;

  @ApiProperty({ description: 'Expense amount' })
  amount!: number;

  @ApiProperty({ description: 'Expense date' })
  expenseDate!: Date;

  @ApiPropertyOptional({ description: 'Description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Vendor ID' })
  vendorId?: string;

  @ApiPropertyOptional({ description: 'Vendor name' })
  vendorName?: string;

  @ApiPropertyOptional({ description: 'Bill ID' })
  billId?: string;

  @ApiPropertyOptional({ description: 'Bill number' })
  billNumber?: string;

  @ApiProperty({ description: 'Expense status', enum: ExpenseStatus })
  status!: ExpenseStatus;

  @ApiPropertyOptional({ description: 'Approved by user ID' })
  approvedById?: string;

  @ApiPropertyOptional({ description: 'Approved by user name' })
  approvedByName?: string;

  @ApiPropertyOptional({ description: 'Approved at' })
  approvedAt?: Date;

  @ApiPropertyOptional({ description: 'Notes' })
  notes?: string;

  @ApiProperty({ description: 'Created by user ID' })
  createdById!: string;

  @ApiProperty({ description: 'Created by user name' })
  createdByName!: string;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;
}

export class ExpenseListResponseDto {
  @ApiProperty({ description: 'List of expenses', type: [ExpenseResponseDto] })
  items!: ExpenseResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;

  @ApiProperty({ description: 'Current page' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages!: number;
}
