import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Account, AccountType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateAccountDto } from '../../presentation/dtos/account/create-account.dto';
import { UpdateAccountDto } from '../../presentation/dtos/account/update-account.dto';
import {
  AccountListResponseDto,
  AccountResponseDto,
} from '../../presentation/dtos/account/account-response.dto';
import { AccountQueryDto } from '../../presentation/dtos/account/account-query.dto';

@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAccountDto): Promise<AccountResponseDto> {
    await this.ensureUniqueConstraints(dto.code, dto.name);

    // Validate parent account if provided
    if (dto.parentId) {
      const parent = await this.prisma.account.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException('Parent account not found');
      }
    }

    const account = await this.prisma.account.create({
      data: {
        code: dto.code,
        name: dto.name,
        type: dto.type,
        parentId: dto.parentId,
        description: dto.description,
        isActive: dto.isActive ?? true,
      },
      include: {
        parent: true,
      },
    });

    return this.mapToResponseDto(account);
  }

  async findAll(query: AccountQueryDto): Promise<AccountListResponseDto> {
    const {
      page = 1,
      limit = 20,
      search,
      type,
      isActive,
      sortBy = 'code',
      sortOrder = 'asc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.AccountWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (type) {
      where.type = type;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const validSortFields = ['code', 'name', 'type', 'createdAt', 'updatedAt'];
    const sortField = validSortFields.includes(sortBy ?? '') ? (sortBy as string) : 'code';

    const [accounts, total] = await Promise.all([
      this.prisma.account.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: sortOrder === 'asc' ? 'asc' : 'desc' },
        include: {
          parent: true,
        },
      }),
      this.prisma.account.count({ where }),
    ]);

    return {
      items: accounts.map((account) => this.mapToResponseDto(account)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<AccountResponseDto> {
    const account = await this.prisma.account.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    return this.mapToResponseDto(account);
  }

  async findByType(type: AccountType): Promise<AccountResponseDto[]> {
    const accounts = await this.prisma.account.findMany({
      where: {
        type,
        isActive: true,
      },
      orderBy: { code: 'asc' },
      include: {
        parent: true,
      },
    });

    return accounts.map((account) => this.mapToResponseDto(account));
  }

  async update(id: string, dto: UpdateAccountDto): Promise<AccountResponseDto> {
    const existing = await this.prisma.account.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Account not found');
    }

    // Check unique constraints if code or name is being updated
    if (dto.code || dto.name) {
      await this.ensureUniqueConstraints(dto.code ?? existing.code, dto.name ?? existing.name, id);
    }

    // Validate parent account if provided
    if (dto.parentId) {
      if (dto.parentId === id) {
        throw new ConflictException('Account cannot be its own parent');
      }
      const parent = await this.prisma.account.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException('Parent account not found');
      }
    }

    const account = await this.prisma.account.update({
      where: { id },
      data: {
        ...(dto.code && { code: dto.code }),
        ...(dto.name && { name: dto.name }),
        ...(dto.type && { type: dto.type }),
        ...(dto.parentId !== undefined && { parentId: dto.parentId }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
      include: {
        parent: true,
      },
    });

    return this.mapToResponseDto(account);
  }

  async remove(id: string): Promise<void> {
    const account = await this.prisma.account.findUnique({
      where: { id },
      include: {
        children: true,
        productsSales: true,
        productsPurchase: true,
        productsInventory: true,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    // Prevent deletion if account has children
    if (account.children.length > 0) {
      throw new ConflictException('Cannot delete account with child accounts');
    }

    // Prevent deletion if account is in use by products
    const inUse =
      account.productsSales.length > 0 ||
      account.productsPurchase.length > 0 ||
      account.productsInventory.length > 0;

    if (inUse) {
      throw new ConflictException(
        'Cannot delete account that is assigned to products. Deactivate it instead.',
      );
    }

    await this.prisma.account.delete({
      where: { id },
    });
  }

  private async ensureUniqueConstraints(
    code: string,
    name: string,
    excludeId?: string,
  ): Promise<void> {
    const codeConflict = await this.prisma.account.findFirst({
      where: {
        code,
        ...(excludeId && { id: { not: excludeId } }),
      },
    });

    if (codeConflict) {
      throw new ConflictException(`Account with code "${code}" already exists`);
    }

    const nameConflict = await this.prisma.account.findFirst({
      where: {
        name,
        ...(excludeId && { id: { not: excludeId } }),
      },
    });

    if (nameConflict) {
      throw new ConflictException(`Account with name "${name}" already exists`);
    }
  }

  private mapToResponseDto(account: Account & { parent?: Account | null }): AccountResponseDto {
    return {
      id: account.id,
      code: account.code,
      name: account.name,
      type: account.type,
      parentId: account.parentId,
      parent: account.parent ? this.mapToResponseDto(account.parent) : null,
      description: account.description,
      isActive: account.isActive,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
    };
  }
}
