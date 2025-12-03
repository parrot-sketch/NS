import { LocationTransferResponseDto } from '../../presentation/dtos/location-transfer/location-transfer-response.dto';

/**
 * Utility for mapping Prisma transfer models to response DTOs
 * Centralized to avoid code duplication
 */
export class TransferMapper {
  static mapToResponseDto(transfer: any): LocationTransferResponseDto {
    return {
      id: transfer.id,
      transferNumber: transfer.transferNumber,
      sourceLocationId: transfer.sourceLocationId,
      sourceLocationName: transfer.sourceLocation.name,
      destinationLocationId: transfer.destinationLocationId,
      destinationLocationName: transfer.destinationLocation.name,
      status: transfer.status,
      requestedDate: transfer.requestedDate,
      requestedById: transfer.requestedById,
      requestedByName: `${transfer.requestedBy.firstName} ${transfer.requestedBy.lastName}`,
      requestReason: transfer.requestReason,
      requestNotes: transfer.requestNotes,
      requiresApproval: transfer.requiresApproval,
      approvedDate: transfer.approvedDate,
      approvedById: transfer.approvedById,
      approvedByName: transfer.approvedBy
        ? `${transfer.approvedBy.firstName} ${transfer.approvedBy.lastName}`
        : undefined,
      approvalNotes: transfer.approvalNotes,
      rejectedReason: transfer.rejectedReason,
      shippedDate: transfer.shippedDate,
      shippedById: transfer.shippedById,
      shippedByName: transfer.shippedBy
        ? `${transfer.shippedBy.firstName} ${transfer.shippedBy.lastName}`
        : undefined,
      receivedDate: transfer.receivedDate,
      receivedById: transfer.receivedById,
      receivedByName: transfer.receivedBy
        ? `${transfer.receivedBy.firstName} ${transfer.receivedBy.lastName}`
        : undefined,
      receivedNotes: transfer.receivedNotes,
      trackingNumber: transfer.trackingNumber,
      carrier: transfer.carrier,
      estimatedArrival: transfer.estimatedArrival,
      internalNotes: transfer.internalNotes,
      items: transfer.items.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        productSku: item.product.sku,
        quantity: item.quantity,
        receivedQuantity: item.receivedQuantity,
        unitCost: item.unitCost ? Number(item.unitCost) : undefined,
        totalCost: item.totalCost ? Number(item.totalCost) : undefined,
        notes: item.notes,
        lotItems: item.lotItems.map((lotItem: any) => ({
          id: lotItem.id,
          lotId: lotItem.lotId,
          lotNumber: lotItem.lot.lotNumber,
          quantity: lotItem.quantity,
          receivedQuantity: lotItem.receivedQuantity,
        })),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
      createdAt: transfer.createdAt,
      updatedAt: transfer.updatedAt,
    };
  }
}









