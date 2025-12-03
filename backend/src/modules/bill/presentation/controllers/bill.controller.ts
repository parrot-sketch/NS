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
import { BillService } from '../../application/services/bill.service';
import { CreateBillDto } from '../dtos/bill/create-bill.dto';
import { UpdateBillDto } from '../dtos/bill/update-bill.dto';
import { BillQueryDto } from '../dtos/bill/bill-query.dto';
import { BillResponseDto, BillListResponseDto } from '../dtos/bill/bill-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { BillStatus } from '@prisma/client';

@ApiTags('Bills')
@ApiBearerAuth()
@Controller('bills')
@UseGuards(JwtAuthGuard)
export class BillController {
  constructor(private readonly billService: BillService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new bill' })
  @ApiResponse({ status: 201, description: 'Bill created successfully', type: BillResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Supplier or order not found' })
  async create(
    @Body() createBillDto: CreateBillDto,
    @CurrentUser() currentUser: any,
  ): Promise<BillResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.billService.create(createBillDto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all bills with pagination and filtering' })
  @ApiResponse({
    status: 200,
    description: 'Bills retrieved successfully',
    type: BillListResponseDto,
  })
  async findAll(@Query() query: BillQueryDto): Promise<BillListResponseDto> {
    return this.billService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a bill by ID' })
  @ApiResponse({ status: 200, description: 'Bill retrieved successfully', type: BillResponseDto })
  @ApiResponse({ status: 404, description: 'Bill not found' })
  async findOne(@Param('id') id: string): Promise<BillResponseDto> {
    return this.billService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a bill' })
  @ApiResponse({ status: 200, description: 'Bill updated successfully', type: BillResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Bill not found' })
  async update(
    @Param('id') id: string,
    @Body() updateBillDto: UpdateBillDto,
    @CurrentUser() currentUser: any,
  ): Promise<BillResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.billService.update(id, updateBillDto, userId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update bill status' })
  @ApiResponse({
    status: 200,
    description: 'Bill status updated successfully',
    type: BillResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Bill not found' })
  @HttpCode(HttpStatus.OK)
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: BillStatus,
  ): Promise<BillResponseDto> {
    return this.billService.updateStatus(id, status);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a bill' })
  @ApiResponse({ status: 200, description: 'Bill deleted successfully' })
  @ApiResponse({ status: 404, description: 'Bill not found' })
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string): Promise<{ message: string }> {
    await this.billService.remove(id);
    return { message: 'Bill deleted successfully' };
  }
}
