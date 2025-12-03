import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Body,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NotificationService } from '../../application/services/notification.service';
import { NotificationQueryDto } from '../dtos/notification-query.dto';
import {
  NotificationListResponseDto,
  NotificationResponseDto,
} from '../dtos/notification-response.dto';
import {
  NotificationPreferencesResponseDto,
  UpdateNotificationPreferencesDto,
} from '../dtos/notification-preferences.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  @ApiOperation({ summary: 'List current user notifications' })
  @ApiResponse({ status: 200, type: NotificationListResponseDto })
  async findMyNotifications(
    @CurrentUser() currentUser: any,
    @Query() query: NotificationQueryDto,
  ): Promise<NotificationListResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.notificationService.findForUser(userId, query);
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiResponse({ status: 200, type: NotificationResponseDto })
  async markAsRead(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ): Promise<NotificationResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.notificationService.markAsRead(userId, id);
  }

  @Patch('mark-all-read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark all notifications as read for the current user' })
  async markAllAsRead(@CurrentUser() currentUser: any): Promise<void> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.notificationService.markAllAsRead(userId);
  }

  @Get('preferences/me')
  @ApiOperation({ summary: 'Get notification preferences for the current user' })
  @ApiResponse({ status: 200, type: NotificationPreferencesResponseDto })
  async getMyPreferences(
    @CurrentUser() currentUser: any,
  ): Promise<NotificationPreferencesResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.notificationService.getPreferencesForUser(userId);
  }

  @Put('preferences/me')
  @ApiOperation({ summary: 'Update notification preferences for the current user' })
  @ApiResponse({ status: 200, type: NotificationPreferencesResponseDto })
  async updateMyPreferences(
    @CurrentUser() currentUser: any,
    @Body() payload: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreferencesResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.notificationService.updatePreferencesForUser(userId, payload);
  }
}
