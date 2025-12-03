import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { PurchaseReceiveService } from '../../application/services/purchase-receive.service';
import { CreatePurchaseReceiveDto } from '../dtos/purchase-receive/create-purchase-receive.dto';
import { UpdatePurchaseReceiveDto } from '../dtos/purchase-receive/update-purchase-receive.dto';
import { PurchaseReceiveQueryDto } from '../dtos/purchase-receive/purchase-receive-query.dto';
import {
  PurchaseReceiveResponseDto,
  PurchaseReceiveListResponseDto,
} from '../dtos/purchase-receive/purchase-receive-response.dto';

@ApiTags('Purchase Receives')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('purchase-receives')
export class PurchaseReceiveController {
  constructor(private readonly purchaseReceiveService: PurchaseReceiveService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new purchase receive' })
  @ApiResponse({
    status: 201,
    description: 'Purchase receive created successfully',
    type: PurchaseReceiveResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async create(
    @Body() dto: CreatePurchaseReceiveDto,
    @CurrentUser() currentUser: any,
  ): Promise<PurchaseReceiveResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.purchaseReceiveService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all purchase receives' })
  @ApiResponse({
    status: 200,
    description: 'List of purchase receives',
    type: PurchaseReceiveListResponseDto,
  })
  async findAll(@Query() query: PurchaseReceiveQueryDto): Promise<PurchaseReceiveListResponseDto> {
    return this.purchaseReceiveService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a purchase receive by ID' })
  @ApiResponse({
    status: 200,
    description: 'Purchase receive details',
    type: PurchaseReceiveResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Purchase receive not found' })
  async findOne(@Param('id') id: string): Promise<PurchaseReceiveResponseDto> {
    return this.purchaseReceiveService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a purchase receive' })
  @ApiResponse({
    status: 200,
    description: 'Purchase receive updated successfully',
    type: PurchaseReceiveResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Purchase receive not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePurchaseReceiveDto,
    @CurrentUser() currentUser?: any,
  ): Promise<PurchaseReceiveResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.purchaseReceiveService.update(id, dto, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete (cancel) a purchase receive' })
  @ApiResponse({ status: 204, description: 'Purchase receive deleted successfully' })
  @ApiResponse({ status: 404, description: 'Purchase receive not found' })
  async remove(@Param('id') id: string, @CurrentUser() currentUser: any): Promise<void> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.purchaseReceiveService.remove(id, userId);
  }
}
