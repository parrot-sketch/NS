import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Brand, BrandStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateBrandDto } from '../../presentation/dtos/brand/create-brand.dto';
import { UpdateBrandDto } from '../../presentation/dtos/brand/update-brand.dto';
import {
  BrandListResponseDto,
  BrandResponseDto,
} from '../../presentation/dtos/brand/brand-response.dto';
import { BrandQueryDto } from '../../presentation/dtos/brand/brand-query.dto';

@Injectable()
export class BrandService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBrandDto): Promise<BrandResponseDto> {
    await this.ensureUniqueConstraints(dto.name, dto.code);

    const brand = await this.prisma.brand.create({
      data: {
        name: dto.name,
        code: dto.code,
        description: dto.description,
        logo: dto.logo,
        website: dto.website,
        country: dto.country,
        status: dto.status ?? BrandStatus.ACTIVE,
        certifications: [],
      },
    });

    return this.mapToResponseDto(brand);
  }

  async findAll(query: BrandQueryDto): Promise<BrandListResponseDto> {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      country,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.BrandWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { country: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (country) {
      where.country = { contains: country, mode: 'insensitive' };
    }

    const validSortFields = ['name', 'country', 'status', 'createdAt', 'updatedAt'];
    const sortField = validSortFields.includes(sortBy ?? '') ? (sortBy as string) : 'createdAt';

    const [brands, total] = await Promise.all([
      this.prisma.brand.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: sortOrder === 'asc' ? 'asc' : 'desc' },
      }),
      this.prisma.brand.count({ where }),
    ]);

    return {
      items: brands.map((brand) => this.mapToResponseDto(brand)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<BrandResponseDto> {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return this.mapToResponseDto(brand);
  }

  async update(id: string, dto: UpdateBrandDto): Promise<BrandResponseDto> {
    const existing = await this.prisma.brand.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    if (dto.name && dto.name !== existing.name) {
      await this.ensureUniqueConstraints(dto.name, undefined, id);
    }

    if (dto.code && dto.code !== existing.code) {
      await this.ensureUniqueConstraints(undefined, dto.code, id);
    }

    const brand = await this.prisma.brand.update({
      where: { id },
      data: {
        ...dto,
      },
    });

    return this.mapToResponseDto(brand);
  }

  async remove(id: string): Promise<void> {
    const brand = await this.prisma.brand.findUnique({ where: { id } });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    await this.prisma.brand.delete({ where: { id } });
  }

  private async ensureUniqueConstraints(
    name?: string,
    code?: string,
    excludeId?: string,
  ): Promise<void> {
    if (name) {
      const existingByName = await this.prisma.brand.findFirst({
        where: {
          name,
          NOT: excludeId ? { id: excludeId } : undefined,
        },
      });

      if (existingByName) {
        throw new ConflictException('Brand name already exists');
      }
    }

    if (code) {
      const existingByCode = await this.prisma.brand.findFirst({
        where: {
          code,
          NOT: excludeId ? { id: excludeId } : undefined,
        },
      });

      if (existingByCode) {
        throw new ConflictException('Brand code already exists');
      }
    }
  }

  private mapToResponseDto(brand: Brand): BrandResponseDto {
    return {
      id: brand.id,
      name: brand.name,
      code: brand.code,
      description: brand.description,
      logo: brand.logo,
      website: brand.website,
      country: brand.country,
      status: brand.status,
      createdAt: brand.createdAt,
      updatedAt: brand.updatedAt,
    };
  }
}
