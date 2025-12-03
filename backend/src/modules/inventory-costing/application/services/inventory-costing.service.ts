/**
 * Inventory Costing Service
 * Calculates Cost of Goods Sold (COGS) using various costing methods
 * Modular, clean, and extensible design
 */

import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CostingMethod } from '@prisma/client';

export interface COGSResult {
  totalCost: number;
  unitCost: number;
  lotBreakdown: Array<{
    lotId: string;
    lotNumber: string;
    quantity: number;
    unitCost: number;
    totalCost: number;
  }>;
}

@Injectable()
export class InventoryCostingService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Calculate COGS based on product's costing method
   */
  async calculateCOGS(
    productId: string,
    locationId: string,
    quantity: number,
    costingMethod: CostingMethod,
    selectedLotIds?: string[], // For SPECIFIC_ID method
  ): Promise<COGSResult> {
    switch (costingMethod) {
      case 'FEFO':
        return this.calculateCOGSFEFO(productId, locationId, quantity);
      case 'FIFO':
        return this.calculateCOGSFIFO(productId, locationId, quantity);
      case 'LIFO':
        return this.calculateCOGSLIFO(productId, locationId, quantity);
      case 'WEIGHTED_AVERAGE':
        return this.calculateCOGSWeightedAverage(productId, locationId, quantity);
      case 'SPECIFIC_ID':
        if (!selectedLotIds || selectedLotIds.length === 0) {
          throw new BadRequestException(
            'Specific Identification method requires manual lot selection',
          );
        }
        return this.calculateCOGSSpecific(productId, locationId, selectedLotIds, quantity);
      case 'STANDARD_COST':
        return this.calculateCOGSStandard(productId, quantity);
      default:
        throw new BadRequestException(`Unsupported costing method: ${costingMethod}`);
    }
  }

  /**
   * FEFO: First Expiry First Out
   * Selects lots with earliest expiry dates first
   */
  private async calculateCOGSFEFO(
    productId: string,
    locationId: string,
    quantity: number,
  ): Promise<COGSResult> {
    const lots = await this.prisma.inventoryLot.findMany({
      where: {
        productId,
        locationId,
        availableQuantity: { gt: 0 },
        OR: [
          { expiryDate: null },
          { expiryDate: { gt: new Date() } }, // Not expired
        ],
      },
      orderBy: [
        { expiryDate: 'asc' }, // Earliest expiry first
        { receivedDate: 'asc' }, // Then by received date
      ],
    });

    return this.selectLotsAndCalculateCOGS(lots, quantity);
  }

  /**
   * FIFO: First In First Out
   * Selects oldest lots first (by received date)
   */
  private async calculateCOGSFIFO(
    productId: string,
    locationId: string,
    quantity: number,
  ): Promise<COGSResult> {
    const lots = await this.prisma.inventoryLot.findMany({
      where: {
        productId,
        locationId,
        availableQuantity: { gt: 0 },
      },
      orderBy: [
        { receivedDate: 'asc' }, // Oldest first
      ],
    });

    return this.selectLotsAndCalculateCOGS(lots, quantity);
  }

  /**
   * LIFO: Last In First Out
   * Selects newest lots first (by received date)
   * Note: Prohibited under IFRS, only allowed in US
   */
  private async calculateCOGSLIFO(
    productId: string,
    locationId: string,
    quantity: number,
  ): Promise<COGSResult> {
    const lots = await this.prisma.inventoryLot.findMany({
      where: {
        productId,
        locationId,
        availableQuantity: { gt: 0 },
      },
      orderBy: [
        { receivedDate: 'desc' }, // Newest first
      ],
    });

    return this.selectLotsAndCalculateCOGS(lots, quantity);
  }

  /**
   * Weighted Average Cost
   * Uses the average cost from InventoryLocation
   */
  private async calculateCOGSWeightedAverage(
    productId: string,
    locationId: string,
    quantity: number,
  ): Promise<COGSResult> {
    const inventoryLocation = await this.prisma.inventoryLocation.findUnique({
      where: {
        productId_locationId: {
          productId,
          locationId,
        },
      },
      select: {
        averageCost: true,
        quantity: true,
      },
    });

    if (!inventoryLocation) {
      throw new BadRequestException(
        `No inventory found for product ${productId} at location ${locationId}`,
      );
    }

    if (inventoryLocation.quantity < quantity) {
      throw new BadRequestException(
        `Insufficient stock. Available: ${inventoryLocation.quantity}, Required: ${quantity}`,
      );
    }

    const unitCost = Number(inventoryLocation.averageCost) || 0;
    const totalCost = unitCost * quantity;

    return {
      totalCost,
      unitCost,
      lotBreakdown: [], // WAC doesn't track individual lots
    };
  }

  /**
   * Specific Identification
   * Uses manually selected lots
   */
  private async calculateCOGSSpecific(
    productId: string,
    locationId: string,
    selectedLotIds: string[],
    totalQuantity: number,
  ): Promise<COGSResult> {
    const lots = await this.prisma.inventoryLot.findMany({
      where: {
        id: { in: selectedLotIds },
        productId,
        locationId,
        availableQuantity: { gt: 0 },
      },
    });

    if (lots.length !== selectedLotIds.length) {
      throw new BadRequestException('One or more selected lots not found');
    }

    // For specific ID, we need quantities per lot
    // This should be provided by the caller, but for now we'll distribute evenly
    // In production, this should come from DispatchItemLot records
    const quantityPerLot = Math.floor(totalQuantity / lots.length);
    const remainder = totalQuantity % lots.length;

    const lotBreakdown = lots.map((lot, index) => {
      const qty = quantityPerLot + (index < remainder ? 1 : 0);
      return {
        lotId: lot.id,
        lotNumber: lot.lotNumber,
        quantity: qty,
        unitCost: Number(lot.unitCost),
        totalCost: Number(lot.unitCost) * qty,
      };
    });

    const totalCost = lotBreakdown.reduce((sum, item) => sum + item.totalCost, 0);
    const unitCost = totalQuantity > 0 ? totalCost / totalQuantity : 0;

    return {
      totalCost,
      unitCost,
      lotBreakdown,
    };
  }

  /**
   * Standard Cost
   * Uses the product's standard cost
   */
  private async calculateCOGSStandard(
    productId: string,
    quantity: number,
  ): Promise<COGSResult> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        standardCost: true,
        name: true,
      },
    });

    if (!product) {
      throw new BadRequestException(`Product ${productId} not found`);
    }

    if (!product.standardCost) {
      throw new BadRequestException(
        `Product ${product.name} does not have a standard cost configured`,
      );
    }

    const unitCost = Number(product.standardCost);
    const totalCost = unitCost * quantity;

    return {
      totalCost,
      unitCost,
      lotBreakdown: [], // Standard cost doesn't track individual lots
    };
  }

  /**
   * Helper: Select lots and calculate COGS
   * Used by FEFO, FIFO, and LIFO methods
   */
  private selectLotsAndCalculateCOGS(
    lots: Array<{
      id: string;
      lotNumber: string;
      availableQuantity: number;
      unitCost: any; // Decimal from Prisma
    }>,
    requiredQuantity: number,
  ): COGSResult {
    if (lots.length === 0) {
      throw new BadRequestException('No available lots found');
    }

    const totalAvailable = lots.reduce((sum, lot) => sum + lot.availableQuantity, 0);
    if (totalAvailable < requiredQuantity) {
      throw new BadRequestException(
        `Insufficient stock. Available: ${totalAvailable}, Required: ${requiredQuantity}`,
      );
    }

    const lotBreakdown: COGSResult['lotBreakdown'] = [];
    let remainingQuantity = requiredQuantity;

    for (const lot of lots) {
      if (remainingQuantity <= 0) break;

      const quantityFromLot = Math.min(remainingQuantity, lot.availableQuantity);
      const unitCost = Number(lot.unitCost);
      const totalCost = unitCost * quantityFromLot;

      lotBreakdown.push({
        lotId: lot.id,
        lotNumber: lot.lotNumber,
        quantity: quantityFromLot,
        unitCost,
        totalCost,
      });

      remainingQuantity -= quantityFromLot;
    }

    const totalCost = lotBreakdown.reduce((sum, item) => sum + item.totalCost, 0);
    const unitCost = requiredQuantity > 0 ? totalCost / requiredQuantity : 0;

    return {
      totalCost,
      unitCost,
      lotBreakdown,
    };
  }

  /**
   * Calculate COGS from existing DispatchItemLot records
   * Used when lots have already been selected (e.g., manual selection or FEFO auto-selection)
   */
  async calculateCOGSFromLotItems(
    dispatchItemId: string,
  ): Promise<COGSResult> {
    const lotItems = await this.prisma.dispatchItemLot.findMany({
      where: { dispatchItemId },
      include: {
        lot: {
          select: {
            id: true,
            lotNumber: true,
            unitCost: true,
          },
        },
      },
    });

    if (lotItems.length === 0) {
      throw new BadRequestException(
        `No lot items found for dispatch item ${dispatchItemId}`,
      );
    }

    const lotBreakdown = lotItems.map((item) => {
      const unitCost = Number(item.lot.unitCost);
      return {
        lotId: item.lot.id,
        lotNumber: item.lot.lotNumber,
        quantity: item.quantity,
        unitCost,
        totalCost: unitCost * item.quantity,
      };
    });

    const totalCost = lotBreakdown.reduce((sum, item) => sum + item.totalCost, 0);
    const totalQuantity = lotBreakdown.reduce((sum, item) => sum + item.quantity, 0);
    const unitCost = totalQuantity > 0 ? totalCost / totalQuantity : 0;

    return {
      totalCost,
      unitCost,
      lotBreakdown,
    };
  }
}

