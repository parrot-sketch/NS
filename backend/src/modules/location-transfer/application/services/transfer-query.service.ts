import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { LocationTransferQueryDto } from '../../presentation/dtos/location-transfer/location-transfer-query.dto';
import {
  LocationTransferResponseDto,
  LocationTransferListResponseDto,
} from '../../presentation/dtos/location-transfer/location-transfer-response.dto';
import { Prisma, TransferStatus } from '@prisma/client';
import { TransferMapper } from '../utils/transfer-mapper.util';

/**
 * Service for querying and listing transfers
 */
@Injectable()
export class TransferQueryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get transfer by ID
   */
  async getById(id: string): Promise<LocationTransferResponseDto> {
    const transfer = await this.prisma.locationTransfer.findUnique({
      where: { id },
      include: {
        sourceLocation: { select: { id: true, name: true } },
        destinationLocation: { select: { id: true, name: true } },
        requestedBy: { select: { id: true, firstName: true, lastName: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true } },
        shippedBy: { select: { id: true, firstName: true, lastName: true } },
        receivedBy: { select: { id: true, firstName: true, lastName: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            lotItems: {
              include: {
                lot: { select: { id: true, lotNumber: true } },
              },
            },
          },
        },
      },
    });

    if (!transfer) {
      throw new NotFoundException(`Transfer with ID "${id}" not found`);
    }

    return TransferMapper.mapToResponseDto(transfer);
  }

  /**
   * List transfers with filters and pagination
   */
  async list(dto: LocationTransferQueryDto): Promise<LocationTransferListResponseDto> {
    const page = dto.page || 1;
    const limit = dto.limit || 20;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.LocationTransferWhereInput = {};

    if (dto.sourceLocationId) {
      where.sourceLocationId = dto.sourceLocationId;
    }

    if (dto.destinationLocationId) {
      where.destinationLocationId = dto.destinationLocationId;
    }

    if (dto.status) {
      where.status = dto.status;
    }

    if (dto.requestedById) {
      where.requestedById = dto.requestedById;
    }

    if (dto.transferNumber) {
      where.transferNumber = { contains: dto.transferNumber, mode: 'insensitive' };
    }

    if (dto.dateFrom || dto.dateTo) {
      where.requestedDate = {};
      if (dto.dateFrom) {
        where.requestedDate.gte = new Date(dto.dateFrom);
      }
      if (dto.dateTo) {
        where.requestedDate.lte = new Date(dto.dateTo);
      }
    }

    if (dto.search) {
      where.OR = [
        { transferNumber: { contains: dto.search, mode: 'insensitive' } },
        { requestReason: { contains: dto.search, mode: 'insensitive' } },
        { requestNotes: { contains: dto.search, mode: 'insensitive' } },
        { internalNotes: { contains: dto.search, mode: 'insensitive' } },
      ];
    }

    // Build order by
    const orderBy: Prisma.LocationTransferOrderByWithRelationInput = {};
    const sortBy = dto.sortBy || 'requestedDate';
    const sortOrder = dto.sortOrder || 'desc';

    if (sortBy === 'requestedDate') {
      orderBy.requestedDate = sortOrder;
    } else if (sortBy === 'transferNumber') {
      orderBy.transferNumber = sortOrder;
    } else if (sortBy === 'status') {
      orderBy.status = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    // Execute query
    const [transfers, total] = await Promise.all([
      this.prisma.locationTransfer.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          sourceLocation: { select: { id: true, name: true } },
          destinationLocation: { select: { id: true, name: true } },
          requestedBy: { select: { id: true, firstName: true, lastName: true } },
          approvedBy: { select: { id: true, firstName: true, lastName: true } },
          shippedBy: { select: { id: true, firstName: true, lastName: true } },
          receivedBy: { select: { id: true, firstName: true, lastName: true } },
          items: {
            include: {
              product: { select: { id: true, name: true, sku: true } },
              lotItems: {
                include: {
                  lot: { select: { id: true, lotNumber: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.locationTransfer.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: transfers.map((transfer) => TransferMapper.mapToResponseDto(transfer)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get in-transit inventory (transfers that are shipped but not yet received)
   */
  async getInTransitInventory(locationId?: string): Promise<LocationTransferResponseDto[]> {
    const where: Prisma.LocationTransferWhereInput = {
      status: {
        in: [TransferStatus.SHIPPED, TransferStatus.IN_TRANSIT],
      },
    };

    if (locationId) {
      where.OR = [
        { sourceLocationId: locationId },
        { destinationLocationId: locationId },
      ];
    }

    const transfers = await this.prisma.locationTransfer.findMany({
      where,
      include: {
        sourceLocation: { select: { id: true, name: true } },
        destinationLocation: { select: { id: true, name: true } },
        requestedBy: { select: { id: true, firstName: true, lastName: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true } },
        shippedBy: { select: { id: true, firstName: true, lastName: true } },
        receivedBy: { select: { id: true, firstName: true, lastName: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            lotItems: {
              include: {
                lot: { select: { id: true, lotNumber: true } },
              },
            },
          },
        },
      },
      orderBy: { shippedDate: 'desc' },
    });

    return transfers.map((transfer) => TransferMapper.mapToResponseDto(transfer));
  }
}

