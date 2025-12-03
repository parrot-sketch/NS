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
import { CustomerService } from '../../application/services/customer.service';
import { CreateCustomerDto } from '../dtos/customer/create-customer.dto';
import { UpdateCustomerDto } from '../dtos/customer/update-customer.dto';
import { CustomerQueryDto } from '../dtos/customer/customer-query.dto';
import {
  CustomerListResponseDto,
  CustomerResponseDto,
} from '../dtos/customer/customer-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customers')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiResponse({ status: 201, type: CustomerResponseDto })
  async create(
    @Body() dto: CreateCustomerDto,
    @CurrentUser() currentUser: any,
  ): Promise<CustomerResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.customerService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List customers with pagination and filtering' })
  @ApiResponse({ status: 200, type: CustomerListResponseDto })
  async findAll(@Query() query: CustomerQueryDto): Promise<CustomerListResponseDto> {
    return this.customerService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer details' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  async findOne(@Param('id') id: string): Promise<CustomerResponseDto> {
    return this.customerService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update customer details' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCustomerDto,
  ): Promise<CustomerResponseDto> {
    return this.customerService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a customer' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.customerService.remove(id);
  }
}
