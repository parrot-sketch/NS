import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IEtimsApiClient } from '../interfaces/etims-api-client.interface';
import { MockEtimsApiClient } from '../clients/mock-etims-api.client';
import { EtimsApiClient } from '../clients/etims-api.client';

/**
 * Factory for creating ETIMS API clients
 * Returns mock client in development or when ETIMS is disabled
 * Returns production client when ETIMS is enabled
 */
@Injectable()
export class EtimsApiClientFactory {
  constructor(
    private readonly configService: ConfigService,
    private readonly mockClient: MockEtimsApiClient,
    private readonly productionClient: EtimsApiClient,
  ) {}

  create(): IEtimsApiClient {
    const etimsConfig = this.configService.get('etims');

    if (!etimsConfig.enabled || etimsConfig.environment === 'sandbox') {
      return this.mockClient;
    }

    return this.productionClient;
  }
}

