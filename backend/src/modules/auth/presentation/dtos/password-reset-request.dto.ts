import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class PasswordResetRequestDto {
  @ApiProperty({
    description: 'Email address associated with the account',
    example: 'user@hospital.org',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}


