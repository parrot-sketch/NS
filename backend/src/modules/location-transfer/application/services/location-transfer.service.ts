import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateLocationTransferDto } from '../../presentation/dtos/location-transfer/create-location-transfer.dto';
import { ApproveTransferDto, RejectTransferDto } from '../../presentation/dtos/location-transfer/approve-transfer.dto';
import { ShipTransferDto } from '../../presentation/dtos/location-transfer/ship-transfer.dto';
import { ReceiveTransferDto } from '../../presentation/dtos/location-transfer/receive-transfer.dto';
import { LocationTransferQueryDto } from '../../presentation/dtos/location-transfer/location-transfer-query.dto';
import {
  LocationTransferResponseDto,
  LocationTransferListResponseDto,
} from '../../presentation/dtos/location-transfer/location-transfer-response.dto';
import { TransferRequestService } from './transfer-request.service';
import { TransferApprovalService } from './transfer-approval.service';
import { TransferExecutionService } from './transfer-execution.service';
import { TransferQueryService } from './transfer-query.service';
import { TransferStatus } from '@prisma/client';

/**
 * Main orchestrator service for location transfers
 * Delegates to specialized services for maintainability
 */
@Injectable()
export class LocationTransferService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestService: TransferRequestService,
    private readonly approvalService: TransferApprovalService,
    private readonly executionService: TransferExecutionService,
    private readonly queryService: TransferQueryService,
  ) {}

  /**
   * Create a new transfer request
   */
  async create(
    dto: CreateLocationTransferDto,
    userId: string,
    userRole?: string,
  ): Promise<LocationTransferResponseDto> {
    return this.requestService.create(dto, userId, userRole);
  }

  /**
   * Get transfer by ID
   */
  async getById(id: string): Promise<LocationTransferResponseDto> {
    return this.queryService.getById(id);
  }

  /**
   * List transfers with filters
   */
  async list(dto: LocationTransferQueryDto): Promise<LocationTransferListResponseDto> {
    return this.queryService.list(dto);
  }

  /**
   * Approve a transfer request
   */
  async approve(
    transferId: string,
    dto: ApproveTransferDto,
    userId: string,
  ): Promise<LocationTransferResponseDto> {
    return this.approvalService.approve(transferId, dto, userId);
  }

  /**
   * Reject a transfer request
   */
  async reject(
    transferId: string,
    dto: RejectTransferDto,
    userId: string,
  ): Promise<LocationTransferResponseDto> {
    return this.approvalService.reject(transferId, dto, userId);
  }

  /**
   * Ship a transfer
   */
  async ship(
    transferId: string,
    dto: ShipTransferDto,
    userId: string,
  ): Promise<LocationTransferResponseDto> {
    return this.executionService.ship(transferId, dto, userId);
  }

  /**
   * Receive a transfer
   */
  async receive(
    transferId: string,
    dto: ReceiveTransferDto,
    userId: string,
  ): Promise<LocationTransferResponseDto> {
    return this.executionService.receive(transferId, dto, userId);
  }

  /**
   * Cancel a transfer
   */
  async cancel(transferId: string, userId: string): Promise<LocationTransferResponseDto> {
    const transfer = await this.prisma.locationTransfer.findUnique({
      where: { id: transferId },
    });

    if (!transfer) {
      throw new Error('Transfer not found'); // Will be caught and converted to NotFoundException
    }

    // Only allow cancellation of pending or approved transfers
    if (transfer.status !== TransferStatus.PENDING && transfer.status !== TransferStatus.APPROVED) {
      throw new BadRequestException(
        `Cannot cancel transfer. Current status: ${transfer.status}. Only PENDING or APPROVED transfers can be cancelled.`,
      );
    }

    const updated = await this.prisma.locationTransfer.update({
      where: { id: transferId },
      data: {
        status: TransferStatus.CANCELLED,
      },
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

    return this.queryService.getById(transferId);
  }

  /**
   * Get in-transit inventory
   */
  async getInTransitInventory(locationId?: string): Promise<LocationTransferResponseDto[]> {
    return this.queryService.getInTransitInventory(locationId);
  }
}




