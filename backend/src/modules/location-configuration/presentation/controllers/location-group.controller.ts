import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LocationGroupService } from '../../application/services/location-group.service';
import { CreateLocationGroupDto } from '../dtos/location-group/create-location-group.dto';
import { LocationGroupResponseDto } from '../dtos/location-group/location-group-response.dto';
import { LocationGroupType } from '@prisma/client';

@ApiTags('Location Groups')
@Controller('location-groups')
export class LocationGroupController {
  constructor(private readonly groupService: LocationGroupService) {}

  @Post()
  @ApiOperation({ summary: 'Create location group' })
  @ApiResponse({ status: 201, type: LocationGroupResponseDto })
  async create(@Body() dto: CreateLocationGroupDto): Promise<LocationGroupResponseDto> {
    return this.groupService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all groups' })
  @ApiResponse({ status: 200, type: [LocationGroupResponseDto] })
  async findAll(
    @Query('includeInactive') includeInactive?: string,
  ): Promise<LocationGroupResponseDto[]> {
    return this.groupService.findAll(includeInactive === 'true');
  }

  @Get('hierarchy')
  @ApiOperation({ summary: 'Get group hierarchy (tree structure)' })
  @ApiResponse({ status: 200, type: [LocationGroupResponseDto] })
  async getHierarchy(): Promise<LocationGroupResponseDto[]> {
    return this.groupService.getHierarchy();
  }

  @Get('type/:type')
  @ApiOperation({ summary: 'Get groups by type' })
  @ApiResponse({ status: 200, type: [LocationGroupResponseDto] })
  async findByType(@Param('type') type: LocationGroupType): Promise<LocationGroupResponseDto[]> {
    return this.groupService.findByType(type);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get group by ID' })
  @ApiResponse({ status: 200, type: LocationGroupResponseDto })
  async findOne(@Param('id') id: string): Promise<LocationGroupResponseDto> {
    return this.groupService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update group' })
  @ApiResponse({ status: 200, type: LocationGroupResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateLocationGroupDto>,
  ): Promise<LocationGroupResponseDto> {
    return this.groupService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete group' })
  @ApiResponse({ status: 204 })
  async remove(@Param('id') id: string): Promise<void> {
    return this.groupService.remove(id);
  }
}
