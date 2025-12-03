import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AccountController } from './presentation/controllers/account.controller';
import { AccountService } from './application/services/account.service';
import { AccountSetupService } from './application/services/account-setup.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import jwtConfig from '../../config/jwt.config';

@Module({
  imports: [
    ConfigModule.forFeature(jwtConfig),
    JwtModule.registerAsync({
      imports: [ConfigModule.forFeature(jwtConfig)],
      useFactory: async (configService: ConfigService) => {
        const jwt = configService.get('jwt');
        return {
          secret: jwt.secret,
          signOptions: {
            expiresIn: jwt.expiresIn,
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [AccountController],
  providers: [AccountService, AccountSetupService, PrismaService, JwtAuthGuard],
  exports: [AccountService, AccountSetupService],
})
export class AccountModule {}
