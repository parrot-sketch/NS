import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { ApproveTransferDto, RejectTransferDto } from '../../presentation/dtos/location-transfer/approve-transfer.dto';
import { LocationTransferResponseDto } from '../../presentation/dtos/location-transfer/location-transfer-response.dto';
import { TransferStatus } from '@prisma/client';
import { TransferMapper } from '../utils/transfer-mapper.util';

/**
 * Service for handling transfer approval/rejection workflow
 */
@Injectable()
export class TransferApprovalService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Approve a transfer request
   */
  async approve(
    transferId: string,
    dto: ApproveTransferDto,
    userId: string,
  ): Promise<LocationTransferResponseDto> {
    const transfer = await this.prisma.locationTransfer.findUnique({
      where: { id: transferId },
      include: {
        sourceLocation: { select: { id: true, name: true } },
        destinationLocation: { select: { id: true, name: true } },
      },
    });

    if (!transfer) {
      throw new NotFoundException(`Transfer with ID "${transferId}" not found`);
    }

    if (transfer.status !== TransferStatus.PENDING) {
      throw new BadRequestException(
        `Cannot approve transfer. Current status: ${transfer.status}. Only PENDING transfers can be approved.`,
      );
    }

    if (!transfer.requiresApproval) {
      throw new BadRequestException('This transfer does not require approval');
    }

    const updated = await this.prisma.locationTransfer.update({
      where: { id: transferId },
      data: {
        status: TransferStatus.APPROVED,
        approvedById: userId,
        approvedDate: new Date(),
        approvalNotes: dto.approvalNotes,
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

    return TransferMapper.mapToResponseDto(updated);
  }

  /**
   * Reject a transfer request
   */
  async reject(
    transferId: string,
    dto: RejectTransferDto,
    userId: string,
  ): Promise<LocationTransferResponseDto> {
    const transfer = await this.prisma.locationTransfer.findUnique({
      where: { id: transferId },
    });

    if (!transfer) {
      throw new NotFoundException(`Transfer with ID "${transferId}" not found`);
    }

    if (transfer.status !== TransferStatus.PENDING) {
      throw new BadRequestException(
        `Cannot reject transfer. Current status: ${transfer.status}. Only PENDING transfers can be rejected.`,
      );
    }

    const updated = await this.prisma.locationTransfer.update({
      where: { id: transferId },
      data: {
        status: TransferStatus.REJECTED,
        rejectedReason: dto.rejectedReason || 'Transfer rejected',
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

    return TransferMapper.mapToResponseDto(updated);
  }
}

