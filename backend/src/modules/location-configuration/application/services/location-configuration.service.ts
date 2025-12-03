import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateLocationConfigurationDto } from '../../presentation/dtos/location-configuration/create-location-configuration.dto';
import { LocationConfigurationResponseDto } from '../../presentation/dtos/location-configuration/location-configuration-response.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class LocationConfigurationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create configuration for a location
   */
  async create(dto: CreateLocationConfigurationDto): Promise<LocationConfigurationResponseDto> {
    // Check if location exists
    const location = await this.prisma.location.findUnique({
      where: { id: dto.locationId },
    });
    if (!location) {
      throw new NotFoundException(`Location with ID "${dto.locationId}" not found`);
    }

    // Check if configuration already exists
    const existing = await this.prisma.locationConfiguration.findUnique({
      where: { locationId: dto.locationId },
    });
    if (existing) {
      throw new BadRequestException(`Configuration already exists for location "${location.name}"`);
    }

    // Validate temperature range
    if (dto.requiresTemperatureControl) {
      if (dto.temperatureRangeMin === undefined || dto.temperatureRangeMax === undefined) {
        throw new BadRequestException(
          'Temperature range is required when temperature control is enabled',
        );
      }
      if (dto.temperatureRangeMin >= dto.temperatureRangeMax) {
        throw new BadRequestException('Minimum temperature must be less than maximum temperature');
      }
    }

    // Validate humidity range
    if (dto.requiresHumidityControl) {
      if (dto.humidityRangeMin === undefined || dto.humidityRangeMax === undefined) {
        throw new BadRequestException(
          'Humidity range is required when humidity control is enabled',
        );
      }
      if (dto.humidityRangeMin >= dto.humidityRangeMax) {
        throw new BadRequestException('Minimum humidity must be less than maximum humidity');
      }
      if (
        dto.humidityRangeMin < 0 ||
        dto.humidityRangeMin > 100 ||
        dto.humidityRangeMax < 0 ||
        dto.humidityRangeMax > 100
      ) {
        throw new BadRequestException('Humidity values must be between 0 and 100');
      }
    }

    // Validate reorder threshold when auto-reorder is enabled
    if (dto.autoReorderEnabled) {
      if (dto.reorderThreshold === undefined || dto.reorderThreshold === null) {
        throw new BadRequestException(
          'Reorder threshold is required when auto-reorder is enabled',
        );
      }
      if (dto.reorderThreshold < 0) {
        throw new BadRequestException('Reorder threshold must be greater than or equal to 0');
      }
    }

    const configuration = await this.prisma.locationConfiguration.create({
      data: {
        locationId: dto.locationId,
        allowNegativeStock: dto.allowNegativeStock ?? false,
        requireApprovalForAdjustments: dto.requireApprovalForAdjustments ?? false,
        autoReorderEnabled: dto.autoReorderEnabled ?? false,
        reorderThreshold: dto.reorderThreshold ? new Prisma.Decimal(dto.reorderThreshold) : null,
        requiresTemperatureControl: dto.requiresTemperatureControl ?? false,
        temperatureRangeMin: dto.temperatureRangeMin
          ? new Prisma.Decimal(dto.temperatureRangeMin)
          : null,
        temperatureRangeMax: dto.temperatureRangeMax
          ? new Prisma.Decimal(dto.temperatureRangeMax)
          : null,
        requiresHumidityControl: dto.requiresHumidityControl ?? false,
        humidityRangeMin: dto.humidityRangeMin ? new Prisma.Decimal(dto.humidityRangeMin) : null,
        humidityRangeMax: dto.humidityRangeMax ? new Prisma.Decimal(dto.humidityRangeMax) : null,
        requiresAccessCode: dto.requiresAccessCode ?? false,
        accessCode: dto.accessCode,
        reportingEnabled: dto.reportingEnabled ?? true,
        analyticsEnabled: dto.analyticsEnabled ?? true,
        customFields: dto.customFields || null,
      },
    });

    return this.mapToResponseDto(configuration);
  }

  /**
   * Get configuration by location ID
   */
  async getByLocationId(locationId: string): Promise<LocationConfigurationResponseDto | null> {
    const configuration = await this.prisma.locationConfiguration.findUnique({
      where: { locationId },
    });

    return configuration ? this.mapToResponseDto(configuration) : null;
  }

  /**
   * Get configuration by ID
   */
  async findOne(id: string): Promise<LocationConfigurationResponseDto> {
    const configuration = await this.prisma.locationConfiguration.findUnique({
      where: { id },
    });

    if (!configuration) {
      throw new NotFoundException(`Location configuration with ID "${id}" not found`);
    }

    return this.mapToResponseDto(configuration);
  }

  /**
   * Update configuration by configuration ID
   */
  async updateById(
    id: string,
    dto: Partial<CreateLocationConfigurationDto>,
  ): Promise<LocationConfigurationResponseDto> {
    const configuration = await this.prisma.locationConfiguration.findUnique({
      where: { id },
    });

    if (!configuration) {
      throw new NotFoundException(`Location configuration with ID "${id}" not found`);
    }

    return this.update(configuration.locationId, dto);
  }

  /**
   * Update configuration
   */
  async update(
    locationId: string,
    dto: Partial<CreateLocationConfigurationDto>,
  ): Promise<LocationConfigurationResponseDto> {
    const configuration = await this.prisma.locationConfiguration.findUnique({
      where: { locationId },
    });

    if (!configuration) {
      // Get location name for better error message
      const location = await this.prisma.location.findUnique({
        where: { id: locationId },
        select: { name: true },
      });
      const locationName = location?.name || locationId;
      throw new NotFoundException(
        `Configuration not found for location "${locationName}"`,
      );
    }

    // Validate temperature range if being updated
    if (dto.requiresTemperatureControl !== undefined && dto.requiresTemperatureControl) {
      const tempMin =
        dto.temperatureRangeMin ??
        (configuration.temperatureRangeMin ? Number(configuration.temperatureRangeMin) : undefined);
      const tempMax =
        dto.temperatureRangeMax ??
        (configuration.temperatureRangeMax ? Number(configuration.temperatureRangeMax) : undefined);

      if (tempMin === undefined || tempMax === undefined) {
        throw new BadRequestException(
          'Temperature range is required when temperature control is enabled',
        );
      }
      if (tempMin >= tempMax) {
        throw new BadRequestException('Minimum temperature must be less than maximum temperature');
      }
    }

    // Validate humidity range if being updated
    if (dto.requiresHumidityControl !== undefined && dto.requiresHumidityControl) {
      const humMin =
        dto.humidityRangeMin ??
        (configuration.humidityRangeMin ? Number(configuration.humidityRangeMin) : undefined);
      const humMax =
        dto.humidityRangeMax ??
        (configuration.humidityRangeMax ? Number(configuration.humidityRangeMax) : undefined);

      if (humMin === undefined || humMax === undefined) {
        throw new BadRequestException(
          'Humidity range is required when humidity control is enabled',
        );
      }
      if (humMin >= humMax) {
        throw new BadRequestException('Minimum humidity must be less than maximum humidity');
      }
    }

    // Validate reorder threshold when auto-reorder is enabled
    const autoReorderEnabled = dto.autoReorderEnabled ?? configuration.autoReorderEnabled;
    if (autoReorderEnabled) {
      const reorderThreshold =
        dto.reorderThreshold !== undefined
          ? dto.reorderThreshold
          : configuration.reorderThreshold
            ? Number(configuration.reorderThreshold)
            : undefined;

      if (reorderThreshold === undefined || reorderThreshold === null) {
        throw new BadRequestException(
          'Reorder threshold is required when auto-reorder is enabled',
        );
      }
      if (reorderThreshold < 0) {
        throw new BadRequestException('Reorder threshold must be greater than or equal to 0');
      }
    }

    const updateData: Prisma.LocationConfigurationUpdateInput = {};

    if (dto.allowNegativeStock !== undefined)
      updateData.allowNegativeStock = dto.allowNegativeStock;
    if (dto.requireApprovalForAdjustments !== undefined)
      updateData.requireApprovalForAdjustments = dto.requireApprovalForAdjustments;
    if (dto.autoReorderEnabled !== undefined)
      updateData.autoReorderEnabled = dto.autoReorderEnabled;
    if (dto.reorderThreshold !== undefined)
      updateData.reorderThreshold = dto.reorderThreshold
        ? new Prisma.Decimal(dto.reorderThreshold)
        : null;
    if (dto.requiresTemperatureControl !== undefined)
      updateData.requiresTemperatureControl = dto.requiresTemperatureControl;
    if (dto.temperatureRangeMin !== undefined)
      updateData.temperatureRangeMin = dto.temperatureRangeMin
        ? new Prisma.Decimal(dto.temperatureRangeMin)
        : null;
    if (dto.temperatureRangeMax !== undefined)
      updateData.temperatureRangeMax = dto.temperatureRangeMax
        ? new Prisma.Decimal(dto.temperatureRangeMax)
        : null;
    if (dto.requiresHumidityControl !== undefined)
      updateData.requiresHumidityControl = dto.requiresHumidityControl;
    if (dto.humidityRangeMin !== undefined)
      updateData.humidityRangeMin = dto.humidityRangeMin
        ? new Prisma.Decimal(dto.humidityRangeMin)
        : null;
    if (dto.humidityRangeMax !== undefined)
      updateData.humidityRangeMax = dto.humidityRangeMax
        ? new Prisma.Decimal(dto.humidityRangeMax)
        : null;
    if (dto.requiresAccessCode !== undefined)
      updateData.requiresAccessCode = dto.requiresAccessCode;
    if (dto.accessCode !== undefined) updateData.accessCode = dto.accessCode;
    if (dto.reportingEnabled !== undefined) updateData.reportingEnabled = dto.reportingEnabled;
    if (dto.analyticsEnabled !== undefined) updateData.analyticsEnabled = dto.analyticsEnabled;
    if (dto.customFields !== undefined) updateData.customFields = dto.customFields || null;

    const updated = await this.prisma.locationConfiguration.update({
      where: { locationId },
      data: updateData,
    });

    return this.mapToResponseDto(updated);
  }

  /**
   * Delete configuration
   */
  async remove(locationId: string): Promise<void> {
    const configuration = await this.prisma.locationConfiguration.findUnique({
      where: { locationId },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuration not found for location "${locationId}"`);
    }

    await this.prisma.locationConfiguration.delete({
      where: { locationId },
    });
  }

  /**
   * Map Prisma model to response DTO
   */
  private mapToResponseDto(configuration: any): LocationConfigurationResponseDto {
    return {
      id: configuration.id,
      locationId: configuration.locationId,
      allowNegativeStock: configuration.allowNegativeStock,
      requireApprovalForAdjustments: configuration.requireApprovalForAdjustments,
      autoReorderEnabled: configuration.autoReorderEnabled,
      reorderThreshold: configuration.reorderThreshold
        ? Number(configuration.reorderThreshold)
        : undefined,
      requiresTemperatureControl: configuration.requiresTemperatureControl,
      temperatureRangeMin: configuration.temperatureRangeMin
        ? Number(configuration.temperatureRangeMin)
        : undefined,
      temperatureRangeMax: configuration.temperatureRangeMax
        ? Number(configuration.temperatureRangeMax)
        : undefined,
      requiresHumidityControl: configuration.requiresHumidityControl,
      humidityRangeMin: configuration.humidityRangeMin
        ? Number(configuration.humidityRangeMin)
        : undefined,
      humidityRangeMax: configuration.humidityRangeMax
        ? Number(configuration.humidityRangeMax)
        : undefined,
      requiresAccessCode: configuration.requiresAccessCode,
      accessCode: configuration.accessCode,
      reportingEnabled: configuration.reportingEnabled,
      analyticsEnabled: configuration.analyticsEnabled,
      customFields: configuration.customFields as Record<string, any> | undefined,
      createdAt: configuration.createdAt,
      updatedAt: configuration.updatedAt,
    };
  }
}
