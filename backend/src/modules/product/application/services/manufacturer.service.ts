import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Manufacturer, ManufacturerStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateManufacturerDto } from '../../presentation/dtos/manufacturer/create-manufacturer.dto';
import { UpdateManufacturerDto } from '../../presentation/dtos/manufacturer/update-manufacturer.dto';
import {
  ManufacturerListResponseDto,
  ManufacturerResponseDto,
} from '../../presentation/dtos/manufacturer/manufacturer-response.dto';
import { ManufacturerQueryDto } from '../../presentation/dtos/manufacturer/manufacturer-query.dto';

@Injectable()
export class ManufacturerService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateManufacturerDto): Promise<ManufacturerResponseDto> {
    await this.ensureUnique(dto.name, dto.code);

    const manufacturer = await this.prisma.manufacturer.create({
      data: {
        name: dto.name,
        code: dto.code,
        legalName: dto.legalName,
        description: dto.description,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        zipCode: dto.zipCode,
        taxId: dto.taxId,
        registrationNumber: dto.registrationNumber,
        fdaRegistrationNumber: dto.fdaRegistrationNumber,
        complianceStatus: dto.complianceStatus,
        status: dto.status ?? ManufacturerStatus.ACTIVE,
        certifications: [],
      },
    });

    return this.mapToResponse(manufacturer);
  }

  async findAll(query: ManufacturerQueryDto): Promise<ManufacturerListResponseDto> {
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
    const where: Prisma.ManufacturerWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { legalName: { contains: search, mode: 'insensitive' } },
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

    const [manufacturers, total] = await Promise.all([
      this.prisma.manufacturer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: sortOrder === 'asc' ? 'asc' : 'desc' },
      }),
      this.prisma.manufacturer.count({ where }),
    ]);

    return {
      items: manufacturers.map((item) => this.mapToResponse(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<ManufacturerResponseDto> {
    const manufacturer = await this.prisma.manufacturer.findUnique({ where: { id } });

    if (!manufacturer) {
      throw new NotFoundException('Manufacturer not found');
    }

    return this.mapToResponse(manufacturer);
  }

  async update(id: string, dto: UpdateManufacturerDto): Promise<ManufacturerResponseDto> {
    const manufacturer = await this.prisma.manufacturer.findUnique({ where: { id } });

    if (!manufacturer) {
      throw new NotFoundException('Manufacturer not found');
    }

    if (dto.name && dto.name !== manufacturer.name) {
      await this.ensureUnique(dto.name, undefined, id);
    }

    if (dto.code && dto.code !== manufacturer.code) {
      await this.ensureUnique(undefined, dto.code, id);
    }

    const updated = await this.prisma.manufacturer.update({
      where: { id },
      data: dto,
    });

    return this.mapToResponse(updated);
  }

  async remove(id: string): Promise<void> {
    const manufacturer = await this.prisma.manufacturer.findUnique({ where: { id } });

    if (!manufacturer) {
      throw new NotFoundException('Manufacturer not found');
    }

    await this.prisma.manufacturer.delete({ where: { id } });
  }

  private async ensureUnique(name?: string, code?: string, excludeId?: string): Promise<void> {
    if (name) {
      const existingByName = await this.prisma.manufacturer.findFirst({
        where: {
          name,
          NOT: excludeId ? { id: excludeId } : undefined,
        },
      });

      if (existingByName) {
        throw new ConflictException('Manufacturer name already exists');
      }
    }

    if (code) {
      const existingByCode = await this.prisma.manufacturer.findFirst({
        where: {
          code,
          NOT: excludeId ? { id: excludeId } : undefined,
        },
      });

      if (existingByCode) {
        throw new ConflictException('Manufacturer code already exists');
      }
    }
  }

  private mapToResponse(manufacturer: Manufacturer): ManufacturerResponseDto {
    return {
      id: manufacturer.id,
      name: manufacturer.name,
      code: manufacturer.code,
      legalName: manufacturer.legalName,
      description: manufacturer.description,
      email: manufacturer.email,
      phone: manufacturer.phone,
      address: manufacturer.address,
      city: manufacturer.city,
      state: manufacturer.state,
      country: manufacturer.country,
      zipCode: manufacturer.zipCode,
      taxId: manufacturer.taxId,
      registrationNumber: manufacturer.registrationNumber,
      fdaRegistrationNumber: manufacturer.fdaRegistrationNumber,
      complianceStatus: manufacturer.complianceStatus,
      status: manufacturer.status,
      createdAt: manufacturer.createdAt,
      updatedAt: manufacturer.updatedAt,
    };
  }
}
