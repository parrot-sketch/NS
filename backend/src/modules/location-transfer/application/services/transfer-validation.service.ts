import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { LocationConfigurationRulesService } from '../../../location-configuration/application/services/location-configuration-rules.service';
import { CreateLocationTransferItemDto } from '../../presentation/dtos/location-transfer/create-location-transfer.dto';

/**
 * Service for validating transfer requests
 */
@Injectable()
export class TransferValidationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configRules: LocationConfigurationRulesService,
  ) {}

  /**
   * Validate locations exist and are active
   */
  async validateLocations(sourceLocationId: string, destinationLocationId: string): Promise<void> {
    if (sourceLocationId === destinationLocationId) {
      throw new BadRequestException('Source and destination locations cannot be the same');
    }

    const [sourceLocation, destinationLocation] = await Promise.all([
      this.prisma.location.findUnique({
        where: { id: sourceLocationId },
        select: { id: true, name: true, isActive: true },
      }),
      this.prisma.location.findUnique({
        where: { id: destinationLocationId },
        select: { id: true, name: true, isActive: true },
      }),
    ]);

    if (!sourceLocation) {
      throw new NotFoundException(`Source location with ID "${sourceLocationId}" not found`);
    }

    if (!destinationLocation) {
      throw new NotFoundException(`Destination location with ID "${destinationLocationId}" not found`);
    }

    if (!sourceLocation.isActive) {
      throw new BadRequestException(`Cannot transfer from inactive location: ${sourceLocation.name}`);
    }

    if (!destinationLocation.isActive) {
      throw new BadRequestException(`Cannot transfer to inactive location: ${destinationLocation.name}`);
    }
  }

  /**
   * Validate stock availability for transfer items
   */
  async validateStockAvailability(
    sourceLocationId: string,
    items: CreateLocationTransferItemDto[],
  ): Promise<void> {
    // Get all products
    const productIds = items.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, sku: true },
    });

    // Get current stock for all products in source location
    const inventoryLocations = await this.prisma.inventoryLocation.findMany({
      where: {
        productId: { in: productIds },
        locationId: sourceLocationId,
      },
      select: {
        productId: true,
        quantity: true,
        availableQuantity: true,
      },
    });

    // Validate each item
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) {
        throw new NotFoundException(`Product with ID "${item.productId}" not found`);
      }

      const inventoryLocation = inventoryLocations.find(
        (il) => il.productId === item.productId,
      );

      const availableStock = inventoryLocation?.availableQuantity || 0;

      if (availableStock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${product.name} (${product.sku}) in source location. Available: ${availableStock}, Required: ${item.quantity}`,
        );
      }

      // Validate stock operation against location configuration
      const stockValidation = await this.configRules.validateStockOperation(
        sourceLocationId,
        item.productId,
        -item.quantity, // Negative for transfer (decreasing stock)
        'transfer',
      );

      if (!stockValidation.isValid) {
        throw new BadRequestException(stockValidation.error);
      }

      // Validate lot quantities if provided
      if (item.lots && item.lots.length > 0) {
        const totalLotQuantity = item.lots.reduce((sum, lot) => sum + lot.quantity, 0);
        if (totalLotQuantity !== item.quantity) {
          throw new BadRequestException(
            `Lot quantities (${totalLotQuantity}) must sum to item quantity (${item.quantity}) for product ${product.sku}`,
          );
        }

        // Validate each lot exists and has sufficient quantity
        for (const lotItem of item.lots) {
          const lot = await this.prisma.inventoryLot.findUnique({
            where: { id: lotItem.lotId },
            select: { id: true, quantity: true, productId: true, locationId: true },
          });

          if (!lot) {
            throw new NotFoundException(`Lot with ID "${lotItem.lotId}" not found`);
          }

          if (lot.productId !== item.productId) {
            throw new BadRequestException(
              `Lot ${lotItem.lotId} does not belong to product ${product.sku}`,
            );
          }

          if (lot.locationId !== sourceLocationId) {
            throw new BadRequestException(
              `Lot ${lotItem.lotId} is not in source location`,
            );
          }

          if (lot.quantity < lotItem.quantity) {
            throw new BadRequestException(
              `Insufficient lot quantity. Available: ${lot.quantity}, Required: ${lotItem.quantity}`,
            );
          }
        }
      }
    }
  }
}









