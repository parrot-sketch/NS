import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateExpenseDto } from '../../presentation/dtos/expense/create-expense.dto';
import { UpdateExpenseDto } from '../../presentation/dtos/expense/update-expense.dto';
import { ExpenseQueryDto } from '../../presentation/dtos/expense/expense-query.dto';
import {
  ExpenseResponseDto,
  ExpenseListResponseDto,
} from '../../presentation/dtos/expense/expense-response.dto';
import { LocationConfigurationRulesService } from '../../../location-configuration/application/services/location-configuration-rules.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import { NotificationService } from '../../../notification/application/services/notification.service';
import { NotificationEventType } from '../../../notification/domain/notification-types';
import { Prisma, ExpenseStatus, AccountType } from '@prisma/client';

@Injectable()
export class ExpenseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configRules: LocationConfigurationRulesService,
    private readonly auditService: AuditService,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Generate unique expense number
   */
  private async generateExpenseNumber(): Promise<string> {
    const prefix = 'EXP';
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');

    // Get the last expense number for this month
    const lastExpense = await this.prisma.expense.findFirst({
      where: {
        expenseNumber: {
          startsWith: `${prefix}-${year}${month}`,
        },
      },
      orderBy: {
        expenseNumber: 'desc',
      },
    });

    let sequence = 1;
    if (lastExpense) {
      const lastSequence = parseInt(lastExpense.expenseNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}-${year}${month}-${String(sequence).padStart(4, '0')}`;
  }

  /**
   * Create a new expense
   */
  async create(dto: CreateExpenseDto, userId?: string): Promise<ExpenseResponseDto> {
    // Validate account exists and is EXPENSE type
    const account = await this.prisma.account.findUnique({
      where: { id: dto.accountId },
      select: { id: true, code: true, name: true, type: true, isActive: true },
    });

    if (!account) {
      throw new NotFoundException(`Account with ID "${dto.accountId}" not found`);
    }

    if (account.type !== AccountType.EXPENSE) {
      throw new BadRequestException(`Account must be of type EXPENSE, got ${account.type}`);
    }

    if (!account.isActive) {
      throw new BadRequestException(`Cannot use inactive account: ${account.name}`);
    }

    // Validate location if provided
    if (dto.locationId) {
      const location = await this.prisma.location.findUnique({
        where: { id: dto.locationId },
        select: { id: true, name: true, isActive: true },
      });

      if (!location) {
        throw new NotFoundException(`Location with ID "${dto.locationId}" not found`);
      }

      if (!location.isActive) {
        throw new BadRequestException(
          `Cannot create expense for inactive location: ${location.name}`,
        );
      }
    }

    // Validate vendor if provided
    if (dto.vendorId) {
      const vendor = await this.prisma.supplier.findUnique({
        where: { id: dto.vendorId },
        select: { id: true, displayName: true },
      });

      if (!vendor) {
        throw new NotFoundException(`Vendor with ID "${dto.vendorId}" not found`);
      }
    }

    // Validate bill if provided
    if (dto.billId) {
      const bill = await this.prisma.bill.findUnique({
        where: { id: dto.billId },
        select: { id: true, billNumber: true },
      });

      if (!bill) {
        throw new NotFoundException(`Bill with ID "${dto.billId}" not found`);
      }
    }

    // Generate expense number
    const expenseNumber = await this.generateExpenseNumber();

    // Check if expense number already exists
    const existingExpense = await this.prisma.expense.findUnique({
      where: { expenseNumber },
    });

    if (existingExpense) {
      throw new BadRequestException(`Expense number "${expenseNumber}" already exists`);
    }

    // Create expense
    const expense = await this.prisma.expense.create({
      data: {
        expenseNumber,
        locationId: dto.locationId,
        accountId: dto.accountId,
        category: dto.category,
        amount: dto.amount,
        expenseDate: new Date(dto.expenseDate),
        description: dto.description,
        vendorId: dto.vendorId,
        billId: dto.billId,
        status: dto.status || ExpenseStatus.PENDING,
        notes: dto.notes,
        createdById: userId || '',
      },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        account: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        vendor: {
          select: {
            id: true,
            displayName: true,
          },
        },
        bill: {
          select: {
            id: true,
            billNumber: true,
          },
        },
        approvedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const response = this.mapToResponseDto(expense);

    await this.auditService.log({
      userId,
      action: 'CREATE',
      resource: 'Expense',
      resourceId: response.id,
      locationId: response.locationId || null,
      status: 'SUCCESS',
      resourceLabel: response.expenseNumber,
      metadata: {
        expenseNumber: response.expenseNumber,
        category: response.category,
        amount: response.amount,
        accountCode: response.accountCode,
        vendorId: response.vendorId,
        billId: response.billId,
      },
      changes: {
        expenseDate: response.expenseDate,
        status: response.status,
      },
    });

    // Notify creator (best-effort – do not fail expense creation if notifications fail)
    if (userId) {
      try {
        await this.notificationService.createNotification({
          userId,
          type: NotificationEventType.EXPENSE_CREATED,
          title: `Expense ${response.expenseNumber} created`,
          body: `An expense of ${response.amount.toFixed(2)} was created for account ${response.accountCode}.`,
          resource: 'Expense',
          resourceId: response.id,
          locationId: response.locationId || null,
          metadata: {
            expenseNumber: response.expenseNumber,
            amount: response.amount,
            category: response.category,
          },
        });
      } catch (error) {
        // Log and continue; notifications should not block core flows
        console.error('Failed to create expense notification (create):', error);
      }
    }

    return response;
  }

  /**
   * Find all expenses with pagination and filtering
   */
  async findAll(query: ExpenseQueryDto): Promise<ExpenseListResponseDto> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ExpenseWhereInput = {};

    // Search filter
    if (query.search) {
      where.OR = [
        { expenseNumber: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    // Status filter
    if (query.status) {
      where.status = query.status;
    }

    // Category filter
    if (query.category) {
      where.category = query.category;
    }

    // Location filter
    if (query.locationId) {
      where.locationId = query.locationId;
    }

    // Account filter
    if (query.accountId) {
      where.accountId = query.accountId;
    }

    // Vendor filter
    if (query.vendorId) {
      where.vendorId = query.vendorId;
    }

    // Date range filter
    if (query.dateFrom || query.dateTo) {
      where.expenseDate = {};
      if (query.dateFrom) {
        where.expenseDate.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        where.expenseDate.lte = new Date(query.dateTo);
      }
    }

    const [expenses, total] = await Promise.all([
      this.prisma.expense.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [query.sortBy || 'expenseDate']: query.sortOrder || 'desc',
        },
        include: {
          location: {
            select: {
              id: true,
              name: true,
            },
          },
          account: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
          vendor: {
            select: {
              id: true,
              displayName: true,
            },
          },
          bill: {
            select: {
              id: true,
              billNumber: true,
            },
          },
          approvedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
      this.prisma.expense.count({ where }),
    ]);

    return {
      items: expenses.map((expense) => this.mapToResponseDto(expense)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Find one expense by ID
   */
  async findOne(id: string): Promise<ExpenseResponseDto> {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        account: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        vendor: {
          select: {
            id: true,
            displayName: true,
          },
        },
        bill: {
          select: {
            id: true,
            billNumber: true,
          },
        },
        approvedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!expense) {
      throw new NotFoundException(`Expense with ID "${id}" not found`);
    }

    return this.mapToResponseDto(expense);
  }

  /**
   * Update expense
   */
  async update(id: string, dto: UpdateExpenseDto, userId?: string): Promise<ExpenseResponseDto> {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
    });

    if (!expense) {
      throw new NotFoundException(`Expense with ID "${id}" not found`);
    }

    // Validate account if being updated
    if (dto.accountId) {
      const account = await this.prisma.account.findUnique({
        where: { id: dto.accountId },
        select: { id: true, type: true, isActive: true },
      });

      if (!account) {
        throw new NotFoundException(`Account with ID "${dto.accountId}" not found`);
      }

      if (account.type !== AccountType.EXPENSE) {
        throw new BadRequestException(`Account must be of type EXPENSE, got ${account.type}`);
      }

      if (!account.isActive) {
        throw new BadRequestException(`Cannot use inactive account`);
      }
    }

    // Update expense
    const updated = await this.prisma.expense.update({
      where: { id },
      data: {
        locationId: dto.locationId,
        accountId: dto.accountId,
        category: dto.category,
        amount: dto.amount,
        expenseDate: dto.expenseDate ? new Date(dto.expenseDate) : undefined,
        description: dto.description,
        vendorId: dto.vendorId,
        billId: dto.billId,
        status: dto.status,
        notes: dto.notes,
      },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        account: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        vendor: {
          select: {
            id: true,
            displayName: true,
          },
        },
        bill: {
          select: {
            id: true,
            billNumber: true,
          },
        },
        approvedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const response = this.mapToResponseDto(updated);

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      resource: 'Expense',
      resourceId: response.id,
      locationId: response.locationId || null,
      status: 'SUCCESS',
      resourceLabel: response.expenseNumber,
      metadata: {
        expenseNumber: response.expenseNumber,
      },
      changes: {
        before: {
          amount: Number(expense.amount),
          status: expense.status,
          category: expense.category,
        },
        after: {
          amount: response.amount,
          status: response.status,
          category: response.category,
        },
      },
    });

    // Notify updater (best-effort)
    if (userId) {
      try {
        await this.notificationService.createNotification({
          userId,
          type: NotificationEventType.EXPENSE_UPDATED,
          title: `Expense ${response.expenseNumber} updated`,
          body: `Expense ${response.expenseNumber} was updated.`,
          resource: 'Expense',
          resourceId: response.id,
          locationId: response.locationId || null,
          metadata: {
            amountBefore: Number(expense.amount),
            amountAfter: response.amount,
            statusBefore: expense.status,
            statusAfter: response.status,
          },
        });
      } catch (error) {
        console.error('Failed to create expense notification (update):', error);
      }
    }

    return response;
  }

  /**
   * Approve expense
   */
  async approve(id: string, userId: string): Promise<ExpenseResponseDto> {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
    });

    if (!expense) {
      throw new NotFoundException(`Expense with ID "${id}" not found`);
    }

    if (expense.status === ExpenseStatus.APPROVED) {
      throw new BadRequestException('Expense is already approved');
    }

    if (expense.status === ExpenseStatus.PAID) {
      throw new BadRequestException('Cannot approve an expense that is already paid');
    }

    const updated = await this.prisma.expense.update({
      where: { id },
      data: {
        status: ExpenseStatus.APPROVED,
        approvedById: userId,
        approvedAt: new Date(),
      },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        account: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        vendor: {
          select: {
            id: true,
            displayName: true,
          },
        },
        bill: {
          select: {
            id: true,
            billNumber: true,
          },
        },
        approvedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const response = this.mapToResponseDto(updated);

    await this.auditService.log({
      userId,
      action: 'UPDATE',
      resource: 'Expense',
      resourceId: response.id,
      locationId: response.locationId || null,
      status: 'SUCCESS',
      resourceLabel: response.expenseNumber,
      metadata: {
        expenseNumber: response.expenseNumber,
      },
      changes: {
        statusBefore: expense.status,
        statusAfter: response.status,
        approvedAt: response.approvedAt,
      },
    });

    // Notify creator if exists (best-effort)
    if (expense.createdById) {
      try {
        await this.notificationService.createNotification({
          userId: expense.createdById,
          type: NotificationEventType.EXPENSE_APPROVED,
          title: `Expense ${response.expenseNumber} approved`,
          body: `Your expense ${response.expenseNumber} was approved.`,
          resource: 'Expense',
          resourceId: response.id,
          locationId: response.locationId || null,
          metadata: {
            expenseNumber: response.expenseNumber,
            amount: response.amount,
            statusBefore: expense.status,
            statusAfter: response.status,
          },
        });
      } catch (error) {
        console.error('Failed to create expense notification (approve):', error);
      }
    }

    return response;
  }

  /**
   * Delete expense
   */
  async remove(id: string): Promise<void> {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
    });

    if (!expense) {
      throw new NotFoundException(`Expense with ID "${id}" not found`);
    }

    // Prevent deletion of approved or paid expenses
    if (expense.status === ExpenseStatus.APPROVED || expense.status === ExpenseStatus.PAID) {
      throw new BadRequestException(`Cannot delete expense with status: ${expense.status}`);
    }

    await this.prisma.expense.delete({
      where: { id },
    });

    await this.auditService.log({
      userId: expense.createdById,
      action: 'DELETE',
      resource: 'Expense',
      resourceId: id,
      locationId: expense.locationId,
      status: 'SUCCESS',
      resourceLabel: expense.expenseNumber,
      metadata: {
        expenseNumber: expense.expenseNumber,
      },
      changes: {
        amount: Number(expense.amount),
        status: expense.status,
        category: expense.category,
      },
    });

    if (expense.createdById) {
      try {
        await this.notificationService.createNotification({
          userId: expense.createdById,
          type: NotificationEventType.EXPENSE_DELETED,
          title: `Expense ${expense.expenseNumber} deleted`,
          body: `Expense ${expense.expenseNumber} was deleted.`,
          resource: 'Expense',
          resourceId: expense.id,
          locationId: expense.locationId || null,
          metadata: {
            expenseNumber: expense.expenseNumber,
            amount: Number(expense.amount),
            status: expense.status,
            category: expense.category,
          },
        });
      } catch (error) {
        console.error('Failed to create expense notification (delete):', error);
      }
    }
  }

  /**
   * Map Prisma expense to response DTO
   */
  private mapToResponseDto(expense: any): ExpenseResponseDto {
    return {
      id: expense.id,
      expenseNumber: expense.expenseNumber,
      locationId: expense.locationId,
      locationName: expense.location?.name,
      accountId: expense.accountId,
      accountCode: expense.account.code,
      accountName: expense.account.name,
      category: expense.category,
      amount: Number(expense.amount),
      expenseDate: expense.expenseDate,
      description: expense.description,
      vendorId: expense.vendorId,
      vendorName: expense.vendor?.displayName,
      billId: expense.billId,
      billNumber: expense.bill?.billNumber,
      status: expense.status,
      approvedById: expense.approvedById,
      approvedByName: expense.approvedBy
        ? `${expense.approvedBy.firstName} ${expense.approvedBy.lastName}`
        : undefined,
      approvedAt: expense.approvedAt,
      notes: expense.notes,
      createdById: expense.createdById,
      createdByName: `${expense.createdBy.firstName} ${expense.createdBy.lastName}`,
      createdAt: expense.createdAt,
      updatedAt: expense.updatedAt,
    };
  }
}
