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
import { AccountService } from '../../application/services/account.service';
import { AccountSetupService } from '../../application/services/account-setup.service';
import { CreateAccountDto } from '../dtos/account/create-account.dto';
import { UpdateAccountDto } from '../dtos/account/update-account.dto';
import { AccountQueryDto } from '../dtos/account/account-query.dto';
import { AccountListResponseDto, AccountResponseDto } from '../dtos/account/account-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { AccountType } from '@prisma/client';

@ApiTags('accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('accounts')
export class AccountController {
  constructor(
    private readonly accountService: AccountService,
    private readonly accountSetupService: AccountSetupService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new account' })
  @ApiResponse({ status: 201, type: AccountResponseDto })
  @ApiResponse({ status: 409, description: 'Account code or name already exists' })
  async create(@Body() dto: CreateAccountDto): Promise<AccountResponseDto> {
    return this.accountService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List accounts with pagination and filtering' })
  @ApiResponse({ status: 200, type: AccountListResponseDto })
  async findAll(@Query() query: AccountQueryDto): Promise<AccountListResponseDto> {
    return this.accountService.findAll(query);
  }

  @Get('by-type/:type')
  @ApiOperation({ summary: 'Get accounts by type' })
  @ApiResponse({ status: 200, type: [AccountResponseDto] })
  async findByType(@Param('type') type: AccountType): Promise<AccountResponseDto[]> {
    return this.accountService.findByType(type);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get account details' })
  @ApiResponse({ status: 200, type: AccountResponseDto })
  @ApiResponse({ status: 404, description: 'Account not found' })
  async findOne(@Param('id') id: string): Promise<AccountResponseDto> {
    return this.accountService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update account details' })
  @ApiResponse({ status: 200, type: AccountResponseDto })
  @ApiResponse({ status: 404, description: 'Account not found' })
  @ApiResponse({ status: 409, description: 'Account code or name already exists' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAccountDto,
  ): Promise<AccountResponseDto> {
    return this.accountService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an account' })
  @ApiResponse({ status: 204, description: 'Account deleted successfully' })
  @ApiResponse({ status: 404, description: 'Account not found' })
  @ApiResponse({ status: 409, description: 'Cannot delete account (has children or in use)' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.accountService.remove(id);
  }

  @Post('setup/ensure')
  @ApiOperation({ summary: 'Ensure all essential accounts exist (auto-setup)' })
  @ApiResponse({ status: 200, description: 'Accounts setup completed' })
  async ensureEssentialAccounts() {
    return this.accountSetupService.ensureEssentialAccounts();
  }

  @Get('setup/status')
  @ApiOperation({ summary: 'Get account setup status' })
  @ApiResponse({ status: 200, description: 'Setup status' })
  async getSetupStatus() {
    return this.accountSetupService.getSetupStatus();
  }
}
