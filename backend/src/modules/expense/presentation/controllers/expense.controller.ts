import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ExpenseService } from '../../application/services/expense.service';
import { CreateExpenseDto } from '../dtos/expense/create-expense.dto';
import { UpdateExpenseDto } from '../dtos/expense/update-expense.dto';
import { ExpenseQueryDto } from '../dtos/expense/expense-query.dto';
import { ExpenseResponseDto, ExpenseListResponseDto } from '../dtos/expense/expense-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('expenses')
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new expense' })
  @ApiResponse({ status: 201, type: ExpenseResponseDto })
  async create(
    @Body() dto: CreateExpenseDto,
    @CurrentUser() currentUser: any,
  ): Promise<ExpenseResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.expenseService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List expenses with pagination and filtering' })
  @ApiResponse({ status: 200, type: ExpenseListResponseDto })
  async findAll(@Query() query: ExpenseQueryDto): Promise<ExpenseListResponseDto> {
    return this.expenseService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get expense details' })
  @ApiResponse({ status: 200, type: ExpenseResponseDto })
  async findOne(@Param('id') id: string): Promise<ExpenseResponseDto> {
    return this.expenseService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update expense details' })
  @ApiResponse({ status: 200, type: ExpenseResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateExpenseDto,
    @CurrentUser() currentUser: any,
  ): Promise<ExpenseResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.expenseService.update(id, dto, userId);
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve an expense' })
  @ApiResponse({ status: 200, type: ExpenseResponseDto })
  async approve(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ): Promise<ExpenseResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.expenseService.approve(id, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an expense' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.expenseService.remove(id);
  }
}
