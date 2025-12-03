import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ManufacturerService } from '../../application/services/manufacturer.service';
import { CreateManufacturerDto } from '../dtos/manufacturer/create-manufacturer.dto';
import { UpdateManufacturerDto } from '../dtos/manufacturer/update-manufacturer.dto';
import {
  ManufacturerListResponseDto,
  ManufacturerResponseDto,
} from '../dtos/manufacturer/manufacturer-response.dto';
import { ManufacturerQueryDto } from '../dtos/manufacturer/manufacturer-query.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('manufacturers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('manufacturers')
export class ManufacturerController {
  constructor(private readonly manufacturerService: ManufacturerService) {}

  @Post()
  @ApiOperation({ summary: 'Create a manufacturer' })
  @ApiResponse({ status: 201, type: ManufacturerResponseDto })
  async create(@Body() dto: CreateManufacturerDto): Promise<ManufacturerResponseDto> {
    return this.manufacturerService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List manufacturers with pagination and filtering' })
  @ApiResponse({ status: 200, type: ManufacturerListResponseDto })
  async findAll(@Query() query: ManufacturerQueryDto): Promise<ManufacturerListResponseDto> {
    return this.manufacturerService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get manufacturer details' })
  @ApiResponse({ status: 200, type: ManufacturerResponseDto })
  async findOne(@Param('id') id: string): Promise<ManufacturerResponseDto> {
    return this.manufacturerService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update manufacturer details' })
  @ApiResponse({ status: 200, type: ManufacturerResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateManufacturerDto,
  ): Promise<ManufacturerResponseDto> {
    return this.manufacturerService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a manufacturer' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.manufacturerService.remove(id);
  }
}
