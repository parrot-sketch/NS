import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UnitOfMeasure, UnitType } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateUnitDto } from '../../presentation/dtos/unit/create-unit.dto';
import { UpdateUnitDto } from '../../presentation/dtos/unit/update-unit.dto';
import {
  UnitListResponseDto,
  UnitResponseDto,
} from '../../presentation/dtos/unit/unit-response.dto';
import { UnitQueryDto } from '../../presentation/dtos/unit/unit-query.dto';

@Injectable()
export class UnitOfMeasureService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUnitDto): Promise<UnitResponseDto> {
    await this.ensureUnique(dto.name, dto.code);

    const unit = await this.prisma.unitOfMeasure.create({
      data: {
        name: dto.name,
        code: dto.code,
        symbol: dto.symbol,
        type: dto.type,
        baseUnit: dto.baseUnit,
        conversionFactor: dto.conversionFactor,
        description: dto.description,
        isActive: dto.isActive ?? true,
      },
    });

    return this.mapToResponse(unit);
  }

  async findAll(query: UnitQueryDto): Promise<UnitListResponseDto> {
    const {
      page = 1,
      limit = 20,
      search,
      type,
      isActive,
      sortBy = 'name',
      sortOrder = 'asc',
    } = query;

    const skip = (page - 1) * limit;
    const where: Prisma.UnitOfMeasureWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { symbol: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (type) {
      where.type = type;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const validSortFields = ['name', 'code', 'type', 'createdAt'];
    const sortField = validSortFields.includes(sortBy ?? '') ? (sortBy as string) : 'name';

    const [units, total] = await Promise.all([
      this.prisma.unitOfMeasure.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: sortOrder === 'desc' ? 'desc' : 'asc' },
      }),
      this.prisma.unitOfMeasure.count({ where }),
    ]);

    return {
      items: units.map((unit) => this.mapToResponse(unit)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<UnitResponseDto> {
    const unit = await this.prisma.unitOfMeasure.findUnique({ where: { id } });
    if (!unit) {
      throw new NotFoundException('Unit not found');
    }
    return this.mapToResponse(unit);
  }

  async update(id: string, dto: UpdateUnitDto): Promise<UnitResponseDto> {
    const existing = await this.prisma.unitOfMeasure.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Unit not found');
    }

    if (dto.name && dto.name !== existing.name) {
      await this.ensureUnique(dto.name, undefined, id);
    }

    if (dto.code && dto.code !== existing.code) {
      await this.ensureUnique(undefined, dto.code, id);
    }

    const updated = await this.prisma.unitOfMeasure.update({
      where: { id },
      data: dto,
    });

    return this.mapToResponse(updated);
  }

  async remove(id: string): Promise<void> {
    const unit = await this.prisma.unitOfMeasure.findUnique({ where: { id } });
    if (!unit) {
      throw new NotFoundException('Unit not found');
    }

    // TODO: consider preventing deletion if products reference this unit
    await this.prisma.unitOfMeasure.delete({ where: { id } });
  }

  private async ensureUnique(name?: string, code?: string, excludeId?: string): Promise<void> {
    if (name) {
      const existingByName = await this.prisma.unitOfMeasure.findFirst({
        where: { name, NOT: excludeId ? { id: excludeId } : undefined },
      });
      if (existingByName) {
        throw new ConflictException('Unit name already exists');
      }
    }

    if (code) {
      const existingByCode = await this.prisma.unitOfMeasure.findFirst({
        where: { code, NOT: excludeId ? { id: excludeId } : undefined },
      });
      if (existingByCode) {
        throw new ConflictException('Unit code already exists');
      }
    }
  }

  private mapToResponse(unit: UnitOfMeasure): UnitResponseDto {
    return {
      id: unit.id,
      name: unit.name,
      code: unit.code,
      symbol: unit.symbol,
      type: unit.type as UnitType,
      baseUnit: unit.baseUnit,
      conversionFactor: unit.conversionFactor ? Number(unit.conversionFactor) : undefined,
      description: unit.description,
      isActive: unit.isActive,
      createdAt: unit.createdAt,
      updatedAt: unit.updatedAt,
    };
  }
}
