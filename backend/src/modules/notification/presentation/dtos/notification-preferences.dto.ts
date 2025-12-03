import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { NotificationDigestFrequency } from '@prisma/client';

export class NotificationPreferencesResponseDto {
  @ApiProperty()
  emailEnabled!: boolean;

  @ApiProperty()
  smsEnabled!: boolean;

  @ApiProperty()
  inAppEnabled!: boolean;

  @ApiProperty()
  criticalViaEmail!: boolean;

  @ApiProperty()
  criticalViaSms!: boolean;

  @ApiProperty({ enum: NotificationDigestFrequency })
  digestFrequency!: NotificationDigestFrequency;
}

export class UpdateNotificationPreferencesDto {
  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  emailEnabled?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  smsEnabled?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  inAppEnabled?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  criticalViaEmail?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  criticalViaSms?: boolean;

  @ApiPropertyOptional({ enum: NotificationDigestFrequency })
  @IsEnum(NotificationDigestFrequency)
  @IsOptional()
  digestFrequency?: NotificationDigestFrequency;
}

