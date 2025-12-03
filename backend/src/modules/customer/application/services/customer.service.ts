import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateCustomerDto } from '../../presentation/dtos/customer/create-customer.dto';
import { UpdateCustomerDto } from '../../presentation/dtos/customer/update-customer.dto';
import { CustomerQueryDto } from '../../presentation/dtos/customer/customer-query.dto';
import {
  CustomerListResponseDto,
  CustomerResponseDto,
} from '../../presentation/dtos/customer/customer-response.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CustomerService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new customer
   */
  async create(dto: CreateCustomerDto, userId?: string): Promise<CustomerResponseDto> {
    // Check if displayName already exists
    const existing = await this.prisma.customer.findUnique({
      where: { displayName: dto.displayName },
    });
    if (existing) {
      throw new BadRequestException(
        `Customer with display name "${dto.displayName}" already exists`,
      );
    }

    // Build data object
    const data: Prisma.CustomerCreateInput = {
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

    const customer = await this.prisma.customer.create({
      data,
    });

    return this.mapToResponseDto(customer);
  }

  /**
   * Get all customers with pagination and filtering
   */
  async findAll(query: CustomerQueryDto): Promise<CustomerListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.CustomerWhereInput = {};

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

    const orderBy: Prisma.CustomerOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy] = query.sortOrder ?? 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.customer.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: customers.map((customer) => this.mapToResponseDto(customer)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get customer by ID
   */
  async findOne(id: string): Promise<CustomerResponseDto> {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID "${id}" not found`);
    }

    return this.mapToResponseDto(customer);
  }

  /**
   * Update customer
   */
  async update(id: string, dto: UpdateCustomerDto): Promise<CustomerResponseDto> {
    const existing = await this.prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Customer with ID "${id}" not found`);
    }

    // Check displayName uniqueness if being updated
    if (dto.displayName && dto.displayName !== existing.displayName) {
      const nameExists = await this.prisma.customer.findUnique({
        where: { displayName: dto.displayName },
      });
      if (nameExists) {
        throw new BadRequestException(
          `Customer with display name "${dto.displayName}" already exists`,
        );
      }
    }

    const updateData: Prisma.CustomerUpdateInput = {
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

    const customer = await this.prisma.customer.update({
      where: { id },
      data: updateData,
    });

    return this.mapToResponseDto(customer);
  }

  /**
   * Delete customer
   */
  async remove(id: string): Promise<void> {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundException(`Customer with ID "${id}" not found`);
    }

    // Check if customer has sales orders
    const salesOrderCount = await this.prisma.salesOrder.count({
      where: { customerId: id },
    });

    if (salesOrderCount > 0) {
      throw new BadRequestException('Cannot delete customer with existing sales orders');
    }

    await this.prisma.customer.delete({ where: { id } });
  }

  /**
   * Map Prisma model to response DTO
   */
  private mapToResponseDto(customer: any): CustomerResponseDto {
    return {
      id: customer.id,
      displayName: customer.displayName,
      salutation: customer.salutation,
      firstName: customer.firstName,
      lastName: customer.lastName,
      companyName: customer.companyName,
      companyId: customer.companyId,
      email: customer.email,
      workPhone: customer.workPhone,
      mobilePhone: customer.mobilePhone,
      currency: customer.currency,
      paymentTerms: customer.paymentTerms,
      taxRateId: customer.taxRateId,
      language: customer.language,
      portalEnabled: customer.portalEnabled,
      status: customer.status,
      rating: customer.rating,
      notes: customer.notes,
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
      // Legacy fields
      name: customer.name,
      contactPerson: customer.contactPerson,
      phone: customer.phone,
      address: customer.address,
    };
  }
}
