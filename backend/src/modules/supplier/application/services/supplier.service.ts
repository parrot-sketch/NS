import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateSupplierDto } from '../../presentation/dtos/supplier/create-supplier.dto';
import { UpdateSupplierDto } from '../../presentation/dtos/supplier/update-supplier.dto';
import { SupplierQueryDto } from '../../presentation/dtos/supplier/supplier-query.dto';
import {
  SupplierListResponseDto,
  SupplierResponseDto,
} from '../../presentation/dtos/supplier/supplier-response.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SupplierService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new supplier
   */
  async create(dto: CreateSupplierDto, userId?: string): Promise<SupplierResponseDto> {
    // Check if displayName already exists
    const existing = await this.prisma.supplier.findUnique({
      where: { displayName: dto.displayName },
    });
    if (existing) {
      throw new BadRequestException(
        `Supplier with display name "${dto.displayName}" already exists`,
      );
    }

    // Build data object
    const data: Prisma.SupplierCreateInput = {
      displayName: dto.displayName,
      salutation: dto.salutation,
      firstName: dto.firstName,
      lastName: dto.lastName,
      companyName: dto.companyName,
      companyId: dto.companyId,
      email: dto.email,
      workPhone: dto.workPhone,
      mobilePhone: dto.mobilePhone,
      currency: dto.currency || 'USD',
      paymentTerms: dto.paymentTerms,
      taxRateId: dto.taxRateId,
      language: dto.language || 'en',
      portalEnabled: dto.portalEnabled || false,
      status: dto.status || 'ACTIVE',
      notes: dto.notes,
      // Legacy fields for backward compatibility
      name: dto.name || dto.displayName,
      contactPerson:
        dto.contactPerson ||
        (dto.firstName && dto.lastName ? `${dto.firstName} ${dto.lastName}` : undefined),
      phone: dto.phone || dto.workPhone,
      address: dto.address,
      ...(userId && {
        createdBy: {
          connect: { id: userId },
        },
      }),
    };

    const supplier = await this.prisma.supplier.create({
      data,
    });

    return this.mapToResponseDto(supplier);
  }

  /**
   * Get all suppliers with pagination and filtering
   */
  async findAll(query: SupplierQueryDto): Promise<SupplierListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.SupplierWhereInput = {};

    if (query.search) {
      where.OR = [
        { displayName: { contains: query.search, mode: 'insensitive' } },
        { companyName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { name: { contains: query.search, mode: 'insensitive' } }, // Legacy field
      ];
    }

    if (query.status) {
      where.status = query.status;
    }

    const orderBy: Prisma.SupplierOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy] = query.sortOrder ?? 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [suppliers, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where,
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.supplier.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: suppliers.map((supplier) => this.mapToResponseDto(supplier)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get supplier by ID
   */
  async findOne(id: string): Promise<SupplierResponseDto> {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
    });

    if (!supplier) {
      throw new NotFoundException(`Supplier with ID "${id}" not found`);
    }

    return this.mapToResponseDto(supplier);
  }

  /**
   * Update supplier
   */
  async update(id: string, dto: UpdateSupplierDto): Promise<SupplierResponseDto> {
    const existing = await this.prisma.supplier.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Supplier with ID "${id}" not found`);
    }

    // Check displayName uniqueness if being updated
    if (dto.displayName && dto.displayName !== existing.displayName) {
      const nameExists = await this.prisma.supplier.findUnique({
        where: { displayName: dto.displayName },
      });
      if (nameExists) {
        throw new BadRequestException(
          `Supplier with display name "${dto.displayName}" already exists`,
        );
      }
    }

    const updateData: Prisma.SupplierUpdateInput = {
      ...(dto.displayName && { displayName: dto.displayName }),
      ...(dto.salutation !== undefined && { salutation: dto.salutation }),
      ...(dto.firstName !== undefined && { firstName: dto.firstName }),
      ...(dto.lastName !== undefined && { lastName: dto.lastName }),
      ...(dto.companyName !== undefined && { companyName: dto.companyName }),
      ...(dto.companyId !== undefined && { companyId: dto.companyId }),
      ...(dto.email !== undefined && { email: dto.email }),
      ...(dto.workPhone !== undefined && { workPhone: dto.workPhone }),
      ...(dto.mobilePhone !== undefined && { mobilePhone: dto.mobilePhone }),
      ...(dto.currency !== undefined && { currency: dto.currency }),
      ...(dto.paymentTerms !== undefined && { paymentTerms: dto.paymentTerms }),
      ...(dto.taxRateId !== undefined && { taxRateId: dto.taxRateId }),
      ...(dto.language !== undefined && { language: dto.language }),
      ...(dto.portalEnabled !== undefined && { portalEnabled: dto.portalEnabled }),
      ...(dto.status !== undefined && { status: dto.status }),
      ...(dto.notes !== undefined && { notes: dto.notes }),
      // Legacy fields
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.contactPerson !== undefined && { contactPerson: dto.contactPerson }),
      ...(dto.phone !== undefined && { phone: dto.phone }),
      ...(dto.address !== undefined && { address: dto.address }),
    };

    const supplier = await this.prisma.supplier.update({
      where: { id },
      data: updateData,
    });

    return this.mapToResponseDto(supplier);
  }

  /**
   * Delete supplier
   */
  async remove(id: string): Promise<void> {
    const supplier = await this.prisma.supplier.findUnique({ where: { id } });
    if (!supplier) {
      throw new NotFoundException(`Supplier with ID "${id}" not found`);
    }

    // Check if supplier has orders
    const orderCount = await this.prisma.order.count({
      where: { supplierId: id },
    });

    if (orderCount > 0) {
      throw new BadRequestException('Cannot delete supplier with existing orders');
    }

    await this.prisma.supplier.delete({ where: { id } });
  }

  /**
   * Map Prisma model to response DTO
   */
  private mapToResponseDto(supplier: any): SupplierResponseDto {
    return {
      id: supplier.id,
      displayName: supplier.displayName,
      salutation: supplier.salutation,
      firstName: supplier.firstName,
      lastName: supplier.lastName,
      companyName: supplier.companyName,
      companyId: supplier.companyId,
      email: supplier.email,
      workPhone: supplier.workPhone,
      mobilePhone: supplier.mobilePhone,
      currency: supplier.currency,
      paymentTerms: supplier.paymentTerms,
      taxRateId: supplier.taxRateId,
      language: supplier.language,
      portalEnabled: supplier.portalEnabled,
      status: supplier.status,
      rating: supplier.rating,
      notes: supplier.notes,
      createdAt: supplier.createdAt,
      updatedAt: supplier.updatedAt,
      // Legacy fields
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      phone: supplier.phone,
      address: supplier.address,
    };
  }
}
