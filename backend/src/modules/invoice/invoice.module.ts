import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { InvoiceController } from './presentation/controllers/invoice.controller';
import { InvoiceService } from './application/services/invoice.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import jwtConfig from '../../config/jwt.config';
import { EtimsModule } from '../etims/etims.module';
import etimsConfig from '../../config/etims.config';

@Module({
  imports: [
    ConfigModule.forFeature(jwtConfig),
    ConfigModule.forFeature(etimsConfig),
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
    forwardRef(() => EtimsModule),
  ],
  controllers: [InvoiceController],
  providers: [InvoiceService, PrismaService, JwtAuthGuard],
  exports: [InvoiceService],
})
export class InvoiceModule {}
