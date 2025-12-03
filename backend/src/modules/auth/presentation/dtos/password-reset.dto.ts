import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, MinLength } from 'class-validator';

export class PasswordResetDto {
  @ApiProperty({
    description: 'Password reset token from email link',
  })
  @IsNotEmpty()
  token: string;

  @ApiProperty({
    description: 'New password',
    minLength: 8,
  })
  @IsNotEmpty()
  @MinLength(8)
  newPassword: string;

  @ApiProperty({
    description: 'Password confirmation (must match newPassword)',
    minLength: 8,
  })
  @IsNotEmpty()
  @MinLength(8)
  confirmPassword: string;
}


