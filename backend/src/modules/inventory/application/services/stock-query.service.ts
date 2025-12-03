import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';

export interface StockAtLocation {
  productId: string;
  locationId: string;
  quantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  minStockLevel?: number | null;
  maxStockLevel?: number | null;
  averageCost?: number | null;
  totalCost?: number | null;
}

export interface StockSummary {
  totalQuantity: number;
  totalAvailable: number;
  totalReserved: number;
  locations: Array<{
    locationId: string;
    locationName: string;
    quantity: number;
    availableQuantity: number;
    reservedQuantity: number;
  }>;
}

/**
 * Service for querying stock information
 * Provides location-aware stock queries
 */
@Injectable()
export class StockQueryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get stock for a product at a specific location
   */
  async getStockAtLocation(
    productId: string,
    locationId: string,
  ): Promise<StockAtLocation | null> {
    const inventoryLocation = await this.prisma.inventoryLocation.findUnique({
      where: {
        productId_locationId: {
          productId,
          locationId,
        },
      },
      select: {
        productId: true,
        locationId: true,
        quantity: true,
        availableQuantity: true,
        reservedQuantity: true,
        minStockLevel: true,
        maxStockLevel: true,
        averageCost: true,
        totalCost: true,
      },
    });

    if (!inventoryLocation) {
      return null;
    }

    return {
      productId: inventoryLocation.productId,
      locationId: inventoryLocation.locationId,
      quantity: inventoryLocation.quantity,
      availableQuantity: inventoryLocation.availableQuantity,
      reservedQuantity: inventoryLocation.reservedQuantity,
      minStockLevel: inventoryLocation.minStockLevel,
      maxStockLevel: inventoryLocation.maxStockLevel,
      averageCost: inventoryLocation.averageCost ? Number(inventoryLocation.averageCost) : null,
      totalCost: inventoryLocation.totalCost ? Number(inventoryLocation.totalCost) : null,
    };
  }

  /**
   * Get available stock quantity for a product at a location
   */
  async getAvailableStock(productId: string, locationId: string): Promise<number> {
    const stock = await this.getStockAtLocation(productId, locationId);
    return stock?.availableQuantity || 0;
  }

  /**
   * Get reserved stock quantity for a product at a location
   */
  async getReservedStock(productId: string, locationId: string): Promise<number> {
    const stock = await this.getStockAtLocation(productId, locationId);
    return stock?.reservedQuantity || 0;
  }

  /**
   * Get stock summary for a product across all locations
   */
  async getStockSummary(productId: string): Promise<StockSummary> {
    const inventoryLocations = await this.prisma.inventoryLocation.findMany({
      where: { productId },
      include: {
        location: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const totalQuantity = inventoryLocations.reduce((sum, il) => sum + il.quantity, 0);
    const totalAvailable = inventoryLocations.reduce((sum, il) => sum + il.availableQuantity, 0);
    const totalReserved = inventoryLocations.reduce((sum, il) => sum + il.reservedQuantity, 0);

    const locations = inventoryLocations.map((il) => ({
      locationId: il.locationId,
      locationName: il.location.name,
      quantity: il.quantity,
      availableQuantity: il.availableQuantity,
      reservedQuantity: il.reservedQuantity,
    }));

    return {
      totalQuantity,
      totalAvailable,
      totalReserved,
      locations,
    };
  }

  /**
   * List stock for multiple products at a location
   */
  async listStockByLocation(
    locationId: string,
    productIds?: string[],
  ): Promise<StockAtLocation[]> {
    const where: any = { locationId };
    if (productIds && productIds.length > 0) {
      where.productId = { in: productIds };
    }

    const inventoryLocations = await this.prisma.inventoryLocation.findMany({
      where,
      select: {
        productId: true,
        locationId: true,
        quantity: true,
        availableQuantity: true,
        reservedQuantity: true,
        minStockLevel: true,
        maxStockLevel: true,
        averageCost: true,
        totalCost: true,
      },
    });

    return inventoryLocations.map((il) => ({
      productId: il.productId,
      locationId: il.locationId,
      quantity: il.quantity,
      availableQuantity: il.availableQuantity,
      reservedQuantity: il.reservedQuantity,
      minStockLevel: il.minStockLevel,
      maxStockLevel: il.maxStockLevel,
      averageCost: il.averageCost ? Number(il.averageCost) : null,
      totalCost: il.totalCost ? Number(il.totalCost) : null,
    }));
  }

  /**
   * Check if product has stock at location
   */
  async hasStock(productId: string, locationId: string): Promise<boolean> {
    const stock = await this.getStockAtLocation(productId, locationId);
    return stock ? stock.quantity > 0 : false;
  }
}









