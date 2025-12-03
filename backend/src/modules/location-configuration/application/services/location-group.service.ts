import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateLocationGroupDto } from '../../presentation/dtos/location-group/create-location-group.dto';
import { LocationGroupResponseDto } from '../../presentation/dtos/location-group/location-group-response.dto';
import { Prisma, LocationGroupType } from '@prisma/client';

@Injectable()
export class LocationGroupService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new location group
   */
  async create(dto: CreateLocationGroupDto): Promise<LocationGroupResponseDto> {
    // Check if code already exists
    const existing = await this.prisma.locationGroup.findUnique({
      where: { code: dto.code },
    });
    if (existing) {
      throw new BadRequestException(`Location group with code "${dto.code}" already exists`);
    }

    // Validate parent group if provided
    if (dto.parentGroupId) {
      const parentGroup = await this.prisma.locationGroup.findUnique({
        where: { id: dto.parentGroupId },
      });
      if (!parentGroup) {
        throw new NotFoundException(`Parent group with ID "${dto.parentGroupId}" not found`);
      }

      // Prevent circular references
      if (dto.parentGroupId === dto.parentGroupId) {
        throw new BadRequestException('Group cannot be its own parent');
      }
    }

    const group = await this.prisma.locationGroup.create({
      data: {
        name: dto.name,
        code: dto.code,
        description: dto.description,
        type: dto.type,
        parentGroupId: dto.parentGroupId,
        isActive: dto.isActive ?? true,
      },
      include: {
        parentGroup: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            locations: true,
            childGroups: true,
          },
        },
      },
    });

    return this.mapToResponseDto(group);
  }

  /**
   * Get all groups
   */
  async findAll(includeInactive = false): Promise<LocationGroupResponseDto[]> {
    const where: Prisma.LocationGroupWhereInput = {};
    if (!includeInactive) {
      where.isActive = true;
    }

    const groups = await this.prisma.locationGroup.findMany({
      where,
      include: {
        parentGroup: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            locations: true,
            childGroups: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return groups.map((g) => this.mapToResponseDto(g));
  }

  /**
   * Get groups by type
   */
  async findByType(type: LocationGroupType): Promise<LocationGroupResponseDto[]> {
    const groups = await this.prisma.locationGroup.findMany({
      where: {
        type,
        isActive: true,
      },
      include: {
        parentGroup: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            locations: true,
            childGroups: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return groups.map((g) => this.mapToResponseDto(g));
  }

  /**
   * Get group hierarchy (tree structure)
   */
  async getHierarchy(): Promise<LocationGroupResponseDto[]> {
    // Get all root groups (no parent)
    const rootGroups = await this.prisma.locationGroup.findMany({
      where: {
        parentGroupId: null,
        isActive: true,
      },
      include: {
        _count: {
          select: {
            locations: true,
            childGroups: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return rootGroups.map((g) => this.mapToResponseDto(g));
  }

  /**
   * Get group by ID
   */
  async findOne(id: string): Promise<LocationGroupResponseDto> {
    const group = await this.prisma.locationGroup.findUnique({
      where: { id },
      include: {
        parentGroup: {
          select: {
            id: true,
            name: true,
          },
        },
        childGroups: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        _count: {
          select: {
            locations: true,
            childGroups: true,
          },
        },
      },
    });

    if (!group) {
      throw new NotFoundException(`Location group with ID "${id}" not found`);
    }

    return this.mapToResponseDto(group);
  }

  /**
   * Update group
   */
  async update(
    id: string,
    dto: Partial<CreateLocationGroupDto>,
  ): Promise<LocationGroupResponseDto> {
    const group = await this.prisma.locationGroup.findUnique({
      where: { id },
    });

    if (!group) {
      throw new NotFoundException(`Location group with ID "${id}" not found`);
    }

    // Check if code is being changed and if new code already exists
    if (dto.code && dto.code !== group.code) {
      const existing = await this.prisma.locationGroup.findUnique({
        where: { code: dto.code },
      });
      if (existing) {
        throw new BadRequestException(`Location group with code "${dto.code}" already exists`);
      }
    }

    // Validate parent group if being updated
    if (dto.parentGroupId !== undefined) {
      if (dto.parentGroupId === id) {
        throw new BadRequestException('Group cannot be its own parent');
      }

      if (dto.parentGroupId) {
        const parentGroup = await this.prisma.locationGroup.findUnique({
          where: { id: dto.parentGroupId },
        });
        if (!parentGroup) {
          throw new NotFoundException(`Parent group with ID "${dto.parentGroupId}" not found`);
        }

        // Check for circular reference (prevent creating cycles)
        const wouldCreateCycle = await this.wouldCreateCycle(id, dto.parentGroupId);
        if (wouldCreateCycle) {
          throw new BadRequestException('Cannot set parent group: would create circular reference');
        }
      }
    }

    const updateData: Prisma.LocationGroupUpdateInput = {};

    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.code !== undefined) updateData.code = dto.code;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.type !== undefined) updateData.type = dto.type;
    if (dto.parentGroupId !== undefined) {
      if (dto.parentGroupId) {
        updateData.parentGroup = { connect: { id: dto.parentGroupId } };
      } else {
        updateData.parentGroup = { disconnect: true };
      }
    }
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    const updated = await this.prisma.locationGroup.update({
      where: { id },
      data: updateData,
      include: {
        parentGroup: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            locations: true,
            childGroups: true,
          },
        },
      },
    });

    return this.mapToResponseDto(updated);
  }

  /**
   * Delete group
   */
  async remove(id: string): Promise<void> {
    const group = await this.prisma.locationGroup.findUnique({
      where: { id },
      include: {
        locations: {
          take: 1,
        },
        childGroups: {
          take: 1,
        },
      },
    });

    if (!group) {
      throw new NotFoundException(`Location group with ID "${id}" not found`);
    }

    // Check if group has locations
    if (group.locations.length > 0) {
      throw new BadRequestException(
        `Cannot delete group "${group.name}" because it has ${group.locations.length} location(s). Remove or reassign locations first.`,
      );
    }

    // Check if group has child groups
    if (group.childGroups.length > 0) {
      throw new BadRequestException(
        `Cannot delete group "${group.name}" because it has ${group.childGroups.length} child group(s). Remove or reassign child groups first.`,
      );
    }

    await this.prisma.locationGroup.delete({
      where: { id },
    });
  }

  /**
   * Check if setting a parent would create a circular reference
   */
  private async wouldCreateCycle(groupId: string, newParentId: string): Promise<boolean> {
    let currentId: string | null = newParentId;
    const visited = new Set<string>();

    while (currentId) {
      if (currentId === groupId) {
        return true; // Would create cycle
      }
      if (visited.has(currentId)) {
        break; // Already checked this branch
      }
      visited.add(currentId);

      const group = await this.prisma.locationGroup.findUnique({
        where: { id: currentId },
        select: { parentGroupId: true },
      });

      currentId = group?.parentGroupId || null;
    }

    return false;
  }

  /**
   * Map Prisma model to response DTO
   */
  private mapToResponseDto(group: any): LocationGroupResponseDto {
    return {
      id: group.id,
      name: group.name,
      code: group.code,
      description: group.description,
      type: group.type,
      parentGroupId: group.parentGroupId,
      parentGroupName: group.parentGroup?.name,
      isActive: group.isActive,
      locationCount: group._count?.locations,
      childGroupCount: group._count?.childGroups,
      createdAt: group.createdAt,
      updatedAt: group.updatedAt,
    };
  }
}
