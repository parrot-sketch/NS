import { registerAs } from '@nestjs/config';

export default registerAs('etims', () => ({
  enabled: process.env.ETIMS_ENABLED === 'true',
  environment: process.env.ETIMS_ENVIRONMENT || 'sandbox',
  apiUrl: process.env.ETIMS_API_URL || 'https://etims-api.kra.go.ke/api/v1',
  apiKey: process.env.ETIMS_API_KEY || '',
  certificatePath: process.env.ETIMS_CERTIFICATE_PATH || '',
  certificatePassword: process.env.ETIMS_CERTIFICATE_PASSWORD || '',
  timeout: parseInt(process.env.ETIMS_TIMEOUT || '30000', 10),
  retryAttempts: parseInt(process.env.ETIMS_RETRY_ATTEMPTS || '3', 10),
  retryDelay: parseInt(process.env.ETIMS_RETRY_DELAY || '5000', 10),
  queueEnabled: process.env.ETIMS_QUEUE_ENABLED !== 'false',
  batchSize: parseInt(process.env.ETIMS_BATCH_SIZE || '10', 10),
  maxRetryCount: parseInt(process.env.ETIMS_MAX_RETRY_COUNT || '5', 10),
}));

