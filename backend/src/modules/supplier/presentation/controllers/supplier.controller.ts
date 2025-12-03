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
import { SupplierService } from '../../application/services/supplier.service';
import { CreateSupplierDto } from '../dtos/supplier/create-supplier.dto';
import { UpdateSupplierDto } from '../dtos/supplier/update-supplier.dto';
import { SupplierQueryDto } from '../dtos/supplier/supplier-query.dto';
import {
  SupplierListResponseDto,
  SupplierResponseDto,
} from '../dtos/supplier/supplier-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('suppliers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('suppliers')
export class SupplierController {
  constructor(private readonly supplierService: SupplierService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new supplier/vendor' })
  @ApiResponse({ status: 201, type: SupplierResponseDto })
  async create(
    @Body() dto: CreateSupplierDto,
    @CurrentUser() currentUser: any,
  ): Promise<SupplierResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.supplierService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List suppliers with pagination and filtering' })
  @ApiResponse({ status: 200, type: SupplierListResponseDto })
  async findAll(@Query() query: SupplierQueryDto): Promise<SupplierListResponseDto> {
    return this.supplierService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get supplier details' })
  @ApiResponse({ status: 200, type: SupplierResponseDto })
  async findOne(@Param('id') id: string): Promise<SupplierResponseDto> {
    return this.supplierService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update supplier details' })
  @ApiResponse({ status: 200, type: SupplierResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSupplierDto,
  ): Promise<SupplierResponseDto> {
    return this.supplierService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a supplier' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.supplierService.remove(id);
  }
}
