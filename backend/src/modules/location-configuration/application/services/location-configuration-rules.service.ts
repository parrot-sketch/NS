import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { LocationConfigurationService } from './location-configuration.service';

export interface StockValidationResult {
  isValid: boolean;
  error?: string;
}

export interface AdjustmentValidationResult {
  requiresApproval: boolean;
  canProceed: boolean;
  error?: string;
}

@Injectable()
export class LocationConfigurationRulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: LocationConfigurationService,
  ) {}

  /**
   * Validate stock operation against location configuration
   */
  async validateStockOperation(
    locationId: string,
    productId: string,
    quantityChange: number, // Positive for increase, negative for decrease
    operation: 'receive' | 'adjustment' | 'sale' | 'dispatch' | 'transfer',
  ): Promise<StockValidationResult> {
    // Get location configuration
    const config = await this.configService.getByLocationId(locationId);

    // If no configuration, use default rules (allow everything)
    if (!config) {
      return { isValid: true };
    }

    // For operations that decrease stock (negative quantityChange)
    if (quantityChange < 0) {
      // Check negative stock rule
      if (!config.allowNegativeStock) {
        // Get current stock in location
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
          },
        });

        const currentStock = inventoryLocation?.quantity || 0;
        const newStock = currentStock + quantityChange; // quantityChange is negative

        if (newStock < 0) {
          // Get location name for better error message
          const location = await this.prisma.location.findUnique({
            where: { id: locationId },
            select: { name: true },
          });
          const locationName = location?.name || locationId;
          return {
            isValid: false,
            error: `Cannot perform operation: would result in negative stock (${newStock}). Current stock: ${currentStock}, Required: ${Math.abs(quantityChange)}. Location "${locationName}" does not allow negative stock.`,
          };
        }
      }
    }

    return { isValid: true };
  }

  /**
   * Validate inventory adjustment against location configuration
   */
  async validateAdjustment(
    locationId: string,
    productId: string,
    quantityBefore: number,
    quantityAfter: number,
    userId?: string,
    hasApproval: boolean = false,
  ): Promise<AdjustmentValidationResult> {
    // Get location configuration
    const config = await this.configService.getByLocationId(locationId);

    // If no configuration, allow adjustment
    if (!config) {
      return {
        requiresApproval: false,
        canProceed: true,
      };
    }

    // Check if approval is required
    if (config.requireApprovalForAdjustments && !hasApproval) {
      return {
        requiresApproval: true,
        canProceed: false,
        error: `Location requires approval for inventory adjustments. Please get approval before proceeding.`,
      };
    }

    // Check negative stock rule
    if (!config.allowNegativeStock && quantityAfter < 0) {
      return {
        requiresApproval: false,
        canProceed: false,
        error: `Cannot adjust stock to negative value (${quantityAfter}). Location does not allow negative stock.`,
      };
    }

    return {
      requiresApproval: config.requireApprovalForAdjustments && !hasApproval,
      canProceed: true,
    };
  }

  /**
   * Validate product can be stored in location (temperature, etc.)
   */
  async validateProductForLocation(
    productId: string,
    locationId: string,
  ): Promise<StockValidationResult> {
    // Get location configuration
    const config = await this.configService.getByLocationId(locationId);

    if (!config) {
      return { isValid: true };
    }

    // Get product details
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        sku: true,
        // Add temperature fields if they exist in Product model
        // storageTemperature: true,
        // storageHumidity: true,
      },
    });

    if (!product) {
      return {
        isValid: false,
        error: `Product not found`,
      };
    }

    // Validate temperature requirements
    if (config.requiresTemperatureControl) {
      // Check if product has temperature requirements
      // This would need product.storageTemperature field
      // For now, we'll just check if the location requires it
      if (!config.temperatureRangeMin || !config.temperatureRangeMax) {
        return {
          isValid: false,
          error: `Location requires temperature control but temperature range is not configured`,
        };
      }

      // If product has temperature requirements, validate them
      // const productTemp = product.storageTemperature;
      // if (productTemp && (productTemp < config.temperatureRangeMin || productTemp > config.temperatureRangeMax)) {
      //   return {
      //     isValid: false,
      //     error: `Product storage temperature ${productTemp}°C is outside location's allowed range (${config.temperatureRangeMin}-${config.temperatureRangeMax}°C)`,
      //   };
      // }
    }

    // Validate humidity requirements
    if (config.requiresHumidityControl) {
      if (!config.humidityRangeMin || !config.humidityRangeMax) {
        return {
          isValid: false,
          error: `Location requires humidity control but humidity range is not configured`,
        };
      }
    }

    return { isValid: true };
  }

  /**
   * Validate access code for location (if required)
   */
  async validateAccessCode(
    locationId: string,
    accessCode?: string,
  ): Promise<StockValidationResult> {
    // Get location configuration
    const config = await this.configService.getByLocationId(locationId);

    if (!config) {
      return { isValid: true };
    }

    // Check if access code is required
    if (config.requiresAccessCode) {
      if (!accessCode) {
        return {
          isValid: false,
          error: `Location requires access code for this operation`,
        };
      }

      if (accessCode !== config.accessCode) {
        return {
          isValid: false,
          error: `Invalid access code for location`,
        };
      }
    }

    return { isValid: true };
  }

  /**
   * Get configuration for a location (with defaults if not exists)
   */
  async getConfigurationWithDefaults(locationId: string) {
    const config = await this.configService.getByLocationId(locationId);

    // Return defaults if no configuration exists
    if (!config) {
      return {
        allowNegativeStock: false,
        requireApprovalForAdjustments: false,
        autoReorderEnabled: false,
        requiresTemperatureControl: false,
        requiresHumidityControl: false,
        requiresAccessCode: false,
        reportingEnabled: true,
        analyticsEnabled: true,
      };
    }

    return config;
  }
}
