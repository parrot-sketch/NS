import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LocationConfigurationService } from './application/services/location-configuration.service';
import { LocationTemplateService } from './application/services/location-template.service';
import { LocationGroupService } from './application/services/location-group.service';
import { LocationConfigurationRulesService } from './application/services/location-configuration-rules.service';
import { LocationConfigurationController } from './presentation/controllers/location-configuration.controller';
import { LocationTemplateController } from './presentation/controllers/location-template.controller';
import { LocationGroupController } from './presentation/controllers/location-group.controller';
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
  providers: [
    LocationConfigurationService,
    LocationTemplateService,
    LocationGroupService,
    LocationConfigurationRulesService,
    JwtAuthGuard,
  ],
  controllers: [
    LocationConfigurationController,
    LocationTemplateController,
    LocationGroupController,
  ],
  exports: [
    LocationConfigurationService,
    LocationTemplateService,
    LocationGroupService,
    LocationConfigurationRulesService,
  ],
})
export class LocationConfigurationModule {}

// Re-export services for easier imports
export { LocationConfigurationService } from './application/services/location-configuration.service';
export { LocationTemplateService } from './application/services/location-template.service';
export { LocationGroupService } from './application/services/location-group.service';
