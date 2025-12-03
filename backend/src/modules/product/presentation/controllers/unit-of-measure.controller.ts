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
import { UnitOfMeasureService } from '../../application/services/unit-of-measure.service';
import { CreateUnitDto } from '../dtos/unit/create-unit.dto';
import { UpdateUnitDto } from '../dtos/unit/update-unit.dto';
import { UnitListResponseDto, UnitResponseDto } from '../dtos/unit/unit-response.dto';
import { UnitQueryDto } from '../dtos/unit/unit-query.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('units')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('units')
export class UnitOfMeasureController {
  constructor(private readonly unitService: UnitOfMeasureService) {}

  @Post()
  @ApiOperation({ summary: 'Create a unit of measure' })
  @ApiResponse({ status: 201, type: UnitResponseDto })
  async create(@Body() dto: CreateUnitDto): Promise<UnitResponseDto> {
    return this.unitService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List units of measure' })
  @ApiResponse({ status: 200, type: UnitListResponseDto })
  async findAll(@Query() query: UnitQueryDto): Promise<UnitListResponseDto> {
    return this.unitService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get unit details' })
  @ApiResponse({ status: 200, type: UnitResponseDto })
  async findOne(@Param('id') id: string): Promise<UnitResponseDto> {
    return this.unitService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a unit of measure' })
  @ApiResponse({ status: 200, type: UnitResponseDto })
  async update(@Param('id') id: string, @Body() dto: UpdateUnitDto): Promise<UnitResponseDto> {
    return this.unitService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a unit of measure' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.unitService.remove(id);
  }
}
