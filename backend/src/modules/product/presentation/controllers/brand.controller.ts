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
import { BrandService } from '../../application/services/brand.service';
import { CreateBrandDto } from '../dtos/brand/create-brand.dto';
import { UpdateBrandDto } from '../dtos/brand/update-brand.dto';
import { BrandQueryDto } from '../dtos/brand/brand-query.dto';
import { BrandListResponseDto, BrandResponseDto } from '../dtos/brand/brand-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('brands')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('brands')
export class BrandController {
  constructor(private readonly brandService: BrandService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new brand' })
  @ApiResponse({ status: 201, type: BrandResponseDto })
  async create(@Body() dto: CreateBrandDto): Promise<BrandResponseDto> {
    return this.brandService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List brands with pagination and filtering' })
  @ApiResponse({ status: 200, type: BrandListResponseDto })
  async findAll(@Query() query: BrandQueryDto): Promise<BrandListResponseDto> {
    return this.brandService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get brand details' })
  @ApiResponse({ status: 200, type: BrandResponseDto })
  async findOne(@Param('id') id: string): Promise<BrandResponseDto> {
    return this.brandService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update brand details' })
  @ApiResponse({ status: 200, type: BrandResponseDto })
  async update(@Param('id') id: string, @Body() dto: UpdateBrandDto): Promise<BrandResponseDto> {
    return this.brandService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a brand' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.brandService.remove(id);
  }
}
