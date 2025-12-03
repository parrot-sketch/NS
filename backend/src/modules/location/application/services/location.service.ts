import {
  BadRequestException,
  Injectable,
  NotFoundException,
  forwardRef,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateLocationDto } from '../../presentation/dtos/location/create-location.dto';
import { UpdateLocationDto } from '../../presentation/dtos/location/update-location.dto';
import { LocationQueryDto } from '../../presentation/dtos/location/location-query.dto';
import {
  LocationListResponseDto,
  LocationResponseDto,
} from '../../presentation/dtos/location/location-response.dto';
import { LocationConfigurationService } from '../../../location-configuration/application/services/location-configuration.service';
import { LocationTemplateService } from '../../../location-configuration/application/services/location-template.service';
import { LocationGroupService } from '../../../location-configuration/application/services/location-group.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class LocationService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => LocationConfigurationService))
    private readonly configService: LocationConfigurationService,
    @Inject(forwardRef(() => LocationTemplateService))
    private readonly templateService: LocationTemplateService,
    @Inject(forwardRef(() => LocationGroupService))
    private readonly groupService: LocationGroupService,
  ) {}

  /**
   * Create a new location (with optional template support)
   */
  async create(dto: CreateLocationDto): Promise<LocationResponseDto> {
    // Check if code already exists
    const existing = await this.prisma.location.findUnique({
      where: { code: dto.code },
    });
    if (existing) {
      throw new BadRequestException(`Location with code "${dto.code}" already exists`);
    }

    // Validate template if provided
    let template = null;
    if (dto.templateId) {
      template = await this.templateService.findOne(dto.templateId);
      if (!template.isActive) {
        throw new BadRequestException(`Template "${template.name}" is not active`);
      }
    }

    // Validate group if provided
    if (dto.groupId) {
      await this.groupService.findOne(dto.groupId); // Throws if not found
    }

    // Validate parent location if provided
    if (dto.parentLocationId) {
      const parentLocation = await this.prisma.location.findUnique({
        where: { id: dto.parentLocationId },
      });
      if (!parentLocation) {
        throw new NotFoundException(`Parent location with ID "${dto.parentLocationId}" not found`);
      }
      if (!parentLocation.isActive) {
        throw new BadRequestException(`Parent location "${parentLocation.name}" is not active`);
      }
      // Prevent circular reference (will be checked after location is created if needed)
    }

    // If setting as default, unset other defaults
    if (dto.isDefault) {
      await this.prisma.location.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }

    // Create location
    const location = await this.prisma.location.create({
      data: {
        name: dto.name,
        code: dto.code,
        type: dto.type,
        description: dto.description || template?.defaultDescription,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        zipCode: dto.zipCode,
        contactPerson: dto.contactPerson,
        phone: dto.phone,
        email: dto.email,
        isActive: dto.isActive ?? true,
        isDefault: dto.isDefault ?? false,
        templateId: dto.templateId,
        groupId: dto.groupId,
        parentLocationId: dto.parentLocationId,
        metadata: dto.metadata ? (dto.metadata as Prisma.InputJsonValue) : null,
      },
      include: {
        template: {
          select: {
            id: true,
            name: true,
          },
        },
        group: {
          select: {
            id: true,
            name: true,
          },
        },
        parentLocation: {
          select: {
            id: true,
            name: true,
          },
        },
        configuration: {
          select: {
            id: true,
          },
        },
      },
    });

    // Auto-create configuration from template if requested
    if (dto.autoCreateConfiguration !== false && template && template.configuration) {
      try {
        await this.configService.create({
          locationId: location.id,
          ...template.configuration,
        });
      } catch (error) {
        // Configuration might already exist, or template config might be invalid
        // Log but don't fail location creation
        console.warn(`Failed to auto-create configuration for location ${location.id}:`, error);
      }
    }

    return this.mapToResponseDto(location);
  }

  /**
   * Create location from template
   */
  async createFromTemplate(
    templateId: string,
    overrides: Partial<CreateLocationDto> = {},
  ): Promise<LocationResponseDto> {
    const template = await this.templateService.findOne(templateId);
    if (!template.isActive) {
      throw new BadRequestException(`Template "${template.name}" is not active`);
    }

    // Generate name and code if not provided
    const name = overrides.name || `${template.defaultNamePrefix || 'Location'} ${Date.now()}`;
    const code = overrides.code || `${template.defaultCodePrefix || 'LOC'}-${Date.now()}`;

    // Merge template defaults with overrides
    const createDto: CreateLocationDto = {
      name,
      code,
      type: template.locationType,
      description: overrides.description || template.defaultDescription,
      address: overrides.address,
      city: overrides.city,
      state: overrides.state,
      country: overrides.country,
      zipCode: overrides.zipCode,
      contactPerson: overrides.contactPerson,
      phone: overrides.phone,
      email: overrides.email,
      isActive: overrides.isActive ?? true,
      isDefault: overrides.isDefault ?? false,
      templateId,
      groupId: overrides.groupId,
      parentLocationId: overrides.parentLocationId,
      metadata: overrides.metadata,
      autoCreateConfiguration: overrides.autoCreateConfiguration ?? true,
    };

    return this.create(createDto);
  }

  /**
   * Get all locations with pagination and filtering
   */
  async findAll(query: LocationQueryDto): Promise<LocationListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.LocationWhereInput = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
        { address: { contains: query.search, mode: 'insensitive' } },
        { city: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    if (query.isDefault !== undefined) {
      where.isDefault = query.isDefault;
    }

    if (query.groupId) {
      where.groupId = query.groupId;
    }

    if (query.templateId) {
      where.templateId = query.templateId;
    }

    const orderBy: Prisma.LocationOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy] = query.sortOrder ?? 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [locations, total] = await Promise.all([
      this.prisma.location.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          template: {
            select: {
              id: true,
              name: true,
            },
          },
          group: {
            select: {
              id: true,
              name: true,
            },
          },
          parentLocation: {
            select: {
              id: true,
              name: true,
            },
          },
          configuration: {
            select: {
              id: true,
            },
          },
        },
      }),
      this.prisma.location.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: locations.map((location) => this.mapToResponseDto(location)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get location by ID
   */
  async findOne(id: string): Promise<LocationResponseDto> {
    const location = await this.prisma.location.findUnique({
      where: { id },
      include: {
        template: {
          select: {
            id: true,
            name: true,
          },
        },
        group: {
          select: {
            id: true,
            name: true,
          },
        },
        parentLocation: {
          select: {
            id: true,
            name: true,
          },
        },
        configuration: {
          select: {
            id: true,
          },
        },
        childLocations: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });

    if (!location) {
      throw new NotFoundException(`Location with ID "${id}" not found`);
    }

    return this.mapToResponseDto(location);
  }

  /**
   * Get default location
   */
  async findDefault(): Promise<LocationResponseDto | null> {
    const location = await this.prisma.location.findFirst({
      where: { isDefault: true, isActive: true },
    });

    return location ? this.mapToResponseDto(location) : null;
  }

  /**
   * Update location
   */
  async update(id: string, dto: UpdateLocationDto): Promise<LocationResponseDto> {
    const location = await this.prisma.location.findUnique({
      where: { id },
    });

    if (!location) {
      throw new NotFoundException(`Location with ID "${id}" not found`);
    }

    // Check if code is being changed and if new code already exists
    if (dto.code && dto.code !== location.code) {
      const existing = await this.prisma.location.findUnique({
        where: { code: dto.code },
      });
      if (existing) {
        throw new BadRequestException(`Location with code "${dto.code}" already exists`);
      }
    }

    // If setting as default, unset other defaults
    if (dto.isDefault && !location.isDefault) {
      await this.prisma.location.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }

    const updated = await this.prisma.location.update({
      where: { id },
      data: dto,
    });

    return this.mapToResponseDto(updated);
  }

  /**
   * Delete location
   */
  async remove(id: string): Promise<void> {
    const location = await this.prisma.location.findUnique({
      where: { id },
      include: {
        inventory: {
          take: 1,
        },
      },
    });

    if (!location) {
      throw new NotFoundException(`Location with ID "${id}" not found`);
    }

    // Check if location has inventory
    if (location.inventory.length > 0) {
      throw new BadRequestException(
        `Cannot delete location "${location.name}" because it has inventory. Please transfer or remove all inventory first.`,
      );
    }

    // Prevent deleting default location
    if (location.isDefault) {
      throw new BadRequestException(
        'Cannot delete the default location. Set another location as default first.',
      );
    }

    await this.prisma.location.delete({
      where: { id },
    });
  }

  /**
   * Map Prisma Location to Response DTO
   */
  private mapToResponseDto(location: any): LocationResponseDto {
    return {
      id: location.id,
      name: location.name,
      code: location.code,
      type: location.type,
      description: location.description,
      address: location.address,
      city: location.city,
      state: location.state,
      country: location.country,
      zipCode: location.zipCode,
      contactPerson: location.contactPerson,
      phone: location.phone,
      email: location.email,
      isActive: location.isActive,
      isDefault: location.isDefault,
      groupId: location.groupId,
      groupName: location.group?.name,
      templateId: location.templateId,
      templateName: location.template?.name,
      parentLocationId: location.parentLocationId,
      parentLocationName: location.parentLocation?.name,
      metadata: location.metadata as Record<string, any> | undefined,
      hasConfiguration: !!location.configuration,
      createdAt: location.createdAt,
      updatedAt: location.updatedAt,
    };
  }
}
