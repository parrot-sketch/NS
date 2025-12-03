import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Category, CategoryStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateCategoryDto } from '../../presentation/dtos/category/create-category.dto';
import { UpdateCategoryDto } from '../../presentation/dtos/category/update-category.dto';
import {
  CategoryListResponseDto,
  CategoryResponseDto,
} from '../../presentation/dtos/category/category-response.dto';
import { CategoryQueryDto } from '../../presentation/dtos/category/category-query.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    await this.validateParent(dto.parentId);

    const category = await this.prisma.category.create({
      data: {
        name: dto.name,
        code: dto.code,
        description: dto.description,
        parentId: dto.parentId,
        displayOrder: dto.displayOrder ?? 0,
        status: dto.status ?? CategoryStatus.ACTIVE,
      },
    });

    return this.mapToResponse(category);
  }

  async findAll(query: CategoryQueryDto): Promise<CategoryListResponseDto> {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      parentId,
      sortBy = 'displayOrder',
      sortOrder = 'asc',
    } = query;

    const skip = (page - 1) * limit;
    const where: Prisma.CategoryWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (parentId) {
      where.parentId = parentId;
    }

    const validSortFields = ['name', 'displayOrder', 'createdAt'];
    const sortField = validSortFields.includes(sortBy ?? '') ? (sortBy as string) : 'displayOrder';

    const [categories, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: sortOrder === 'desc' ? 'desc' : 'asc' },
      }),
      this.prisma.category.count({ where }),
    ]);

    return {
      items: categories.map((category) => this.mapToResponse(category)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<CategoryResponseDto> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return this.mapToResponse(category);
  }

  async findTree(): Promise<CategoryResponseDto[]> {
    const categories = await this.prisma.category.findMany({
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });

    const map = new Map<string, CategoryResponseDto>();
    const roots: CategoryResponseDto[] = [];

    categories.forEach((cat) => {
      map.set(cat.id, { ...this.mapToResponse(cat), children: [] });
    });

    map.forEach((cat) => {
      if (cat.parentId) {
        const parent = map.get(cat.parentId);
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(cat);
        }
      } else {
        roots.push(cat);
      }
    });

    return roots;
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryResponseDto> {
    const category = await this.prisma.category.findUnique({ where: { id } });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (dto.parentId) {
      if (dto.parentId === id) {
        throw new BadRequestException('Category cannot be its own parent');
      }
      await this.validateParent(dto.parentId);
    }

    const updated = await this.prisma.category.update({
      where: { id },
      data: dto,
    });

    return this.mapToResponse(updated);
  }

  async remove(id: string): Promise<void> {
    const category = await this.prisma.category.findUnique({ where: { id } });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const childCount = await this.prisma.category.count({
      where: { parentId: id },
    });

    if (childCount > 0) {
      throw new BadRequestException('Cannot delete a category that has child categories');
    }

    await this.prisma.category.delete({ where: { id } });
  }

  private async validateParent(parentId?: string): Promise<void> {
    if (!parentId) return;

    const parent = await this.prisma.category.findUnique({ where: { id: parentId } });
    if (!parent) {
      throw new BadRequestException('Parent category not found');
    }
  }

  private mapToResponse(category: Category): CategoryResponseDto {
    return {
      id: category.id,
      name: category.name,
      code: category.code,
      description: category.description,
      parentId: category.parentId,
      displayOrder: category.displayOrder,
      status: category.status,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}
