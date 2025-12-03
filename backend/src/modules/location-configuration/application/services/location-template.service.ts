import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateLocationTemplateDto } from '../../presentation/dtos/location-template/create-location-template.dto';
import { LocationTemplateResponseDto } from '../../presentation/dtos/location-template/location-template-response.dto';
import { Prisma, LocationType } from '@prisma/client';

@Injectable()
export class LocationTemplateService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new location template
   */
  async create(dto: CreateLocationTemplateDto): Promise<LocationTemplateResponseDto> {
    const template = await this.prisma.locationTemplate.create({
      data: {
        name: dto.name,
        description: dto.description,
        locationType: dto.locationType,
        defaultNamePrefix: dto.defaultNamePrefix,
        defaultCodePrefix: dto.defaultCodePrefix,
        defaultDescription: dto.defaultDescription,
        configuration: dto.configuration as Prisma.InputJsonValue,
        includeAddress: dto.includeAddress ?? true,
        includeContact: dto.includeContact ?? true,
        includeTemperatureControl: dto.includeTemperatureControl ?? false,
        isActive: dto.isActive ?? true,
        isSystem: false, // User-created templates are not system templates
      },
    });

    return this.mapToResponseDto(template);
  }

  /**
   * Get all templates
   */
  async findAll(includeInactive = false): Promise<LocationTemplateResponseDto[]> {
    const where: Prisma.LocationTemplateWhereInput = {};
    if (!includeInactive) {
      where.isActive = true;
    }

    const templates = await this.prisma.locationTemplate.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return templates.map((t) => this.mapToResponseDto(t));
  }

  /**
   * Get templates by location type
   */
  async findByLocationType(locationType: LocationType): Promise<LocationTemplateResponseDto[]> {
    const templates = await this.prisma.locationTemplate.findMany({
      where: {
        locationType,
        isActive: true,
      },
      orderBy: { name: 'asc' },
    });

    return templates.map((t) => this.mapToResponseDto(t));
  }

  /**
   * Get template by ID
   */
  async findOne(id: string): Promise<LocationTemplateResponseDto> {
    const template = await this.prisma.locationTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException(`Location template with ID "${id}" not found`);
    }

    return this.mapToResponseDto(template);
  }

  /**
   * Update template
   */
  async update(
    id: string,
    dto: Partial<CreateLocationTemplateDto>,
  ): Promise<LocationTemplateResponseDto> {
    const template = await this.prisma.locationTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException(`Location template with ID "${id}" not found`);
    }

    // Prevent editing system templates
    if (template.isSystem) {
      throw new BadRequestException('Cannot modify system templates');
    }

    const updateData: Prisma.LocationTemplateUpdateInput = {};

    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.locationType !== undefined) updateData.locationType = dto.locationType;
    if (dto.defaultNamePrefix !== undefined) updateData.defaultNamePrefix = dto.defaultNamePrefix;
    if (dto.defaultCodePrefix !== undefined) updateData.defaultCodePrefix = dto.defaultCodePrefix;
    if (dto.defaultDescription !== undefined)
      updateData.defaultDescription = dto.defaultDescription;
    if (dto.configuration !== undefined)
      updateData.configuration = dto.configuration as Prisma.InputJsonValue;
    if (dto.includeAddress !== undefined) updateData.includeAddress = dto.includeAddress;
    if (dto.includeContact !== undefined) updateData.includeContact = dto.includeContact;
    if (dto.includeTemperatureControl !== undefined)
      updateData.includeTemperatureControl = dto.includeTemperatureControl;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    const updated = await this.prisma.locationTemplate.update({
      where: { id },
      data: updateData,
    });

    return this.mapToResponseDto(updated);
  }

  /**
   * Delete template
   */
  async remove(id: string): Promise<void> {
    const template = await this.prisma.locationTemplate.findUnique({
      where: { id },
      include: {
        locations: {
          take: 1,
        },
      },
    });

    if (!template) {
      throw new NotFoundException(`Location template with ID "${id}" not found`);
    }

    // Prevent deleting system templates
    if (template.isSystem) {
      throw new BadRequestException('Cannot delete system templates');
    }

    // Check if template is in use
    if (template.locations.length > 0) {
      throw new BadRequestException(
        `Cannot delete template "${template.name}" because it is being used by ${template.locations.length} location(s)`,
      );
    }

    await this.prisma.locationTemplate.delete({
      where: { id },
    });
  }

  /**
   * Map Prisma model to response DTO
   */
  private mapToResponseDto(template: any): LocationTemplateResponseDto {
    return {
      id: template.id,
      name: template.name,
      description: template.description,
      locationType: template.locationType,
      defaultNamePrefix: template.defaultNamePrefix,
      defaultCodePrefix: template.defaultCodePrefix,
      defaultDescription: template.defaultDescription,
      configuration: template.configuration as Record<string, any>,
      includeAddress: template.includeAddress,
      includeContact: template.includeContact,
      includeTemperatureControl: template.includeTemperatureControl,
      isActive: template.isActive,
      isSystem: template.isSystem,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    };
  }
}
