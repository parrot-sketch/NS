import {
  Controller,
  Get,
  Query,
  UseGuards,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DashboardService } from '../../application/services/dashboard.service';
import { DashboardResponseDto } from '../dtos/dashboard-response.dto';
import { DashboardQueryDto } from '../dtos/dashboard-query.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @ApiOperation({
    summary: 'Get comprehensive dashboard data',
    description:
      'Get dashboard KPIs and overview data. Optionally filter by locationId to show location-specific data. If locationId is not provided, shows aggregated data across all locations.',
  })
  @ApiResponse({ status: 200, type: DashboardResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid location ID or location not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getDashboard(
    @Query() query: DashboardQueryDto,
    @CurrentUser() currentUser: any,
  ): Promise<DashboardResponseDto> {
    try {
      const userId = currentUser?.sub || currentUser?.id;
      return await this.dashboardService.getDashboardData(query.locationId, userId);
    } catch (error) {
      // Re-throw with proper HTTP exception
      if (error instanceof Error) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException('Unable to load dashboard data');
    }
  }
}
