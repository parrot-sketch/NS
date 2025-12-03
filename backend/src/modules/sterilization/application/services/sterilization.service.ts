import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaClient, SterilizationMethod, SterilizationStatus } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateSterilizationEventDto } from '../../presentation/dtos/sterilization/create-sterilization-event.dto';
import { SterilizationQueryDto } from '../../presentation/dtos/sterilization/sterilization-query.dto';
import {
  SterilizationEventListResponseDto,
  SterilizationEventResponseDto,
} from '../../presentation/dtos/sterilization/sterilization-response.dto';

const sterilizationInclude = {
  product: {
    select: {
      id: true,
      name: true,
      sku: true,
    },
  },
  lot: {
    select: {
      id: true,
      lotNumber: true,
      sterilizationStatus: true,
      lastSterilizedAt: true,
    },
  },
  location: {
    select: {
      id: true,
      name: true,
      code: true,
    },
  },
  technician: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
    },
  },
} as const satisfies Prisma.SterilizationEventInclude;

type SterilizationEventWithRelations = Prisma.SterilizationEventGetPayload<{
  include: typeof sterilizationInclude;
}>;

@Injectable()
export class SterilizationService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly includeMap = sterilizationInclude;

  private mapToResponse(event: SterilizationEventWithRelations): SterilizationEventResponseDto {
    return {
      id: event.id,
      productId: event.product.id,
      productName: event.product.name,
      productSku: event.product.sku,
      lotId: event.lot.id,
      lotNumber: event.lot.lotNumber,
      locationId: event.location.id,
      locationName: event.location.name,
      method: event.method as SterilizationMethod,
      sterilizedAt: event.sterilizedAt,
      nextDueAt: event.nextDueAt,
      technicianId: event.technician?.id,
      technicianName: event.technician
        ? `${event.technician.firstName} ${event.technician.lastName}`.trim()
        : undefined,
      notes: event.notes,
      lotStatus: event.lot.sterilizationStatus as SterilizationStatus,
      lotLastSterilizedAt: event.lot.lastSterilizedAt,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    };
  }

  async logEvent(
    dto: CreateSterilizationEventDto,
    userId?: string,
  ): Promise<SterilizationEventResponseDto> {
    const lot = await this.prisma.inventoryLot.findUnique({
      where: { id: dto.lotId },
      select: {
        id: true,
        productId: true,
        locationId: true,
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
      },
    });

    if (!lot) {
      throw new NotFoundException('Inventory lot not found');
    }

    if (dto.productId && dto.productId !== lot.productId) {
      throw new BadRequestException('Lot does not belong to provided product');
    }

    const locationId = dto.locationId || lot.locationId;
    const location = await this.prisma.location.findUnique({
      where: { id: locationId },
      select: { id: true, name: true, isActive: true },
    });

    if (!location) {
      throw new NotFoundException('Location not found');
    }

    if (!location.isActive) {
      throw new BadRequestException('Cannot log sterilization event for inactive locations');
    }

    const eventDate = dto.sterilizedAt ? new Date(dto.sterilizedAt) : new Date();
    const nextDueAt = dto.nextDueAt ? new Date(dto.nextDueAt) : null;

    const event = await this.prisma.$transaction(async (tx) => {
      const created = await tx.sterilizationEvent.create({
        data: {
          productId: lot.productId,
          lotId: lot.id,
          locationId,
          method: dto.method,
          technicianId: userId || null,
          sterilizedAt: eventDate,
          nextDueAt,
          notes: dto.notes,
        },
        include: this.includeMap,
      });

      await tx.inventoryLot.update({
        where: { id: lot.id },
        data: {
          lastSterilizedAt: eventDate,
          sterilizationStatus: SterilizationStatus.STERILIZED,
        },
      });

      return created;
    });

    return this.mapToResponse(event);
  }

  async findAll(query: SterilizationQueryDto): Promise<SterilizationEventListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.SterilizationEventWhereInput = {};

    if (query.productId) where.productId = query.productId;
    if (query.lotId) where.lotId = query.lotId;
    if (query.locationId) where.locationId = query.locationId;
    if (query.method) where.method = query.method;
    if (query.dateFrom || query.dateTo) {
      where.sterilizedAt = {};
      if (query.dateFrom) {
        where.sterilizedAt.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        where.sterilizedAt.lte = new Date(query.dateTo);
      }
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.sterilizationEvent.findMany({
        where,
        include: this.includeMap,
        orderBy: { sterilizedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.sterilizationEvent.count({ where }),
    ]);

    return {
      items: items.map((event) => this.mapToResponse(event)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<SterilizationEventResponseDto> {
    const event = await this.prisma.sterilizationEvent.findUnique({
      where: { id },
      include: this.includeMap,
    });

    if (!event) {
      throw new NotFoundException('Sterilization event not found');
    }

    return this.mapToResponse(event);
  }
}
