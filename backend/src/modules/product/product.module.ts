import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BrandController } from './presentation/controllers/brand.controller';
import { BrandService } from './application/services/brand.service';
import { ManufacturerController } from './presentation/controllers/manufacturer.controller';
import { ManufacturerService } from './application/services/manufacturer.service';
import { CategoryController } from './presentation/controllers/category.controller';
import { CategoryService } from './application/services/category.service';
import { UnitOfMeasureController } from './presentation/controllers/unit-of-measure.controller';
import { UnitOfMeasureService } from './application/services/unit-of-measure.service';
import { ProductController } from './presentation/controllers/product.controller';
import { ProductService } from './application/services/product.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import { InventoryModule } from '../inventory/inventory.module';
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
    InventoryModule,
  ],
  controllers: [
    BrandController,
    ManufacturerController,
    CategoryController,
    UnitOfMeasureController,
    ProductController,
  ],
  providers: [
    BrandService,
    ManufacturerService,
    CategoryService,
    UnitOfMeasureService,
    ProductService,
    PrismaService,
    JwtAuthGuard,
  ],
  exports: [
    BrandService,
    ManufacturerService,
    CategoryService,
    UnitOfMeasureService,
    ProductService,
  ],
})
export class ProductModule {}
