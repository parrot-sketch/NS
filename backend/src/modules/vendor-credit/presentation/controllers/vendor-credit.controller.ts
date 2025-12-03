import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { VendorCreditService } from '../../application/services/vendor-credit.service';
import { CreateVendorCreditDto } from '../dtos/vendor-credit/create-vendor-credit.dto';
import { VendorCreditQueryDto } from '../dtos/vendor-credit/vendor-credit-query.dto';
import {
  VendorCreditListResponseDto,
  VendorCreditResponseDto,
} from '../dtos/vendor-credit/vendor-credit-response.dto';
import { ApplyVendorCreditDto } from '../dtos/vendor-credit/apply-vendor-credit.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('Vendor Credits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('vendor-credits')
export class VendorCreditController {
  constructor(private readonly vendorCreditService: VendorCreditService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new vendor credit (DRAFT)' })
  @ApiResponse({
    status: 201,
    description: 'Vendor credit created successfully',
    type: VendorCreditResponseDto,
  })
  async create(
    @Body() dto: CreateVendorCreditDto,
    @CurrentUser() currentUser: any,
  ): Promise<VendorCreditResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.vendorCreditService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List vendor credits with pagination and filtering' })
  @ApiResponse({
    status: 200,
    description: 'Vendor credits retrieved successfully',
    type: VendorCreditListResponseDto,
  })
  async findAll(
    @Query() query: VendorCreditQueryDto,
  ): Promise<VendorCreditListResponseDto> {
    return this.vendorCreditService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single vendor credit by ID' })
  @ApiResponse({
    status: 200,
    description: 'Vendor credit retrieved successfully',
    type: VendorCreditResponseDto,
  })
  async findOne(@Param('id') id: string): Promise<VendorCreditResponseDto> {
    return this.vendorCreditService.findOne(id);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve a vendor credit (no inventory/AP side-effects yet)' })
  @ApiResponse({
    status: 200,
    description: 'Vendor credit approved successfully',
    type: VendorCreditResponseDto,
  })
  async approve(@Param('id') id: string): Promise<VendorCreditResponseDto> {
    return this.vendorCreditService.approve(id);
  }

  @Post(':id/apply')
  @ApiOperation({ summary: 'Apply a vendor credit amount to a bill' })
  @ApiResponse({
    status: 200,
    description: 'Vendor credit applied to bill successfully',
    type: VendorCreditResponseDto,
  })
  async applyToBill(
    @Param('id') id: string,
    @Body() dto: ApplyVendorCreditDto,
  ): Promise<VendorCreditResponseDto> {
    return this.vendorCreditService.applyToBill(id, dto);
  }
}


