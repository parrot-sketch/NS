import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { LocationConfigurationRulesService } from '../../../location-configuration/application/services/location-configuration-rules.service';

export interface StockAvailabilityResult {
  isAvailable: boolean;
  availableQuantity: number;
  currentQuantity: number;
  reservedQuantity: number;
  error?: string;
}

/**
 * Service for validating stock operations
 * Centralizes all stock validation logic
 */
@Injectable()
export class StockValidationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configRules: LocationConfigurationRulesService,
  ) {}

  /**
   * Validate stock availability for a product at a location
   */
  async validateStockAvailability(
    productId: string,
    locationId: string,
    requiredQuantity: number,
  ): Promise<StockAvailabilityResult> {
    const inventoryLocation = await this.prisma.inventoryLocation.findUnique({
      where: {
        productId_locationId: {
          productId,
          locationId,
        },
      },
      select: {
        quantity: true,
        availableQuantity: true,
        reservedQuantity: true,
      },
    });

    const currentQuantity = inventoryLocation?.quantity || 0;
    const availableQuantity = inventoryLocation?.availableQuantity || 0;
    const reservedQuantity = inventoryLocation?.reservedQuantity || 0;

    if (availableQuantity < requiredQuantity) {
      return {
        isAvailable: false,
        availableQuantity,
        currentQuantity,
        reservedQuantity,
        error: `Insufficient stock. Available: ${availableQuantity}, Required: ${requiredQuantity}`,
      };
    }

    return {
      isAvailable: true,
      availableQuantity,
      currentQuantity,
      reservedQuantity,
    };
  }

  /**
   * Validate stock operation against location configuration rules
   */
  async validateStockOperation(
    locationId: string,
    productId: string,
    quantityChange: number,
    operation: 'receive' | 'adjustment' | 'sale' | 'dispatch' | 'transfer',
  ): Promise<{ isValid: boolean; error?: string }> {
    return this.configRules.validateStockOperation(locationId, productId, quantityChange, operation);
  }

  /**
   * Validate adjustment operation
   */
  async validateAdjustment(
    locationId: string,
    productId: string,
    quantityBefore: number,
    quantityAfter: number,
    userId?: string,
    hasApproval: boolean = false,
  ): Promise<{ requiresApproval: boolean; canProceed: boolean; error?: string }> {
    return this.configRules.validateAdjustment(
      locationId,
      productId,
      quantityBefore,
      quantityAfter,
      userId,
      hasApproval,
    );
  }

  /**
   * Check if location exists and is active
   */
  async validateLocation(locationId: string): Promise<{ isValid: boolean; error?: string }> {
    const location = await this.prisma.location.findUnique({
      where: { id: locationId },
      select: { id: true, name: true, isActive: true },
    });

    if (!location) {
      return {
        isValid: false,
        error: `Location with ID "${locationId}" not found`,
      };
    }

    if (!location.isActive) {
      return {
        isValid: false,
        error: `Cannot perform stock operation on inactive location: ${location.name}`,
      };
    }

    return { isValid: true };
  }

  /**
   * Check if product exists
   */
  async validateProduct(productId: string): Promise<{ isValid: boolean; error?: string }> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true, sku: true },
    });

    if (!product) {
      return {
        isValid: false,
        error: `Product with ID "${productId}" not found`,
      };
    }

    return { isValid: true };
  }
}









