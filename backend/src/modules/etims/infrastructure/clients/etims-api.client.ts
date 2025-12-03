import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, AxiosError } from 'axios';
import { IEtimsApiClient } from '../interfaces/etims-api-client.interface';
import { EtimsInvoicePayload, EtimsResponse } from '../../domain/value-objects';
import * as fs from 'fs';
import * as https from 'https';

/**
 * Production ETIMS API Client
 * Handles real communication with KRA ETIMS API
 */
@Injectable()
export class EtimsApiClient implements IEtimsApiClient {
  private readonly logger = new Logger(EtimsApiClient.name);
  private readonly axiosInstance: AxiosInstance;
  private readonly config: {
    apiUrl: string;
    apiKey: string;
    timeout: number;
    certificatePath?: string;
    certificatePassword?: string;
  };

  constructor(private readonly configService: ConfigService) {
    const etimsConfig = this.configService.get('etims');

    this.config = {
      apiUrl: etimsConfig.apiUrl,
      apiKey: etimsConfig.apiKey,
      timeout: etimsConfig.timeout,
      certificatePath: etimsConfig.certificatePath,
      certificatePassword: etimsConfig.certificatePassword,
    };

    // Create axios instance with certificate if provided
    const httpsAgent = this.createHttpsAgent();

    this.axiosInstance = axios.create({
      baseURL: this.config.apiUrl,
      timeout: this.config.timeout,
      httpsAgent,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.config.apiKey,
      },
    });

    // Add request/response interceptors for logging
    this.setupInterceptors();
  }

  private createHttpsAgent(): https.Agent | undefined {
    if (!this.config.certificatePath) {
      this.logger.warn('No certificate path provided, using default HTTPS agent');
      return undefined;
    }

    try {
      if (!fs.existsSync(this.config.certificatePath)) {
        throw new Error(`Certificate file not found: ${this.config.certificatePath}`);
      }

      // Load certificate (implementation depends on certificate format)
      // This is a placeholder - actual implementation depends on certificate type
      const cert = fs.readFileSync(this.config.certificatePath);

      return new https.Agent({
        cert,
        // Additional certificate options may be needed based on KRA requirements
      });
    } catch (error) {
      this.logger.error('Failed to create HTTPS agent with certificate', error);
      throw new BadRequestException('Invalid ETIMS certificate configuration');
    }
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.axiosInstance.interceptors.request.use(
      (config) => {
        this.logger.debug('ETIMS API Request', {
          method: config.method,
          url: config.url,
        });
        return config;
      },
      (error) => {
        this.logger.error('ETIMS API Request Error', error);
        return Promise.reject(error);
      },
    );

    // Response interceptor
    this.axiosInstance.interceptors.response.use(
      (response) => {
        this.logger.debug('ETIMS API Response', {
          status: response.status,
          url: response.config.url,
        });
        return response;
      },
      (error: AxiosError) => {
        this.logger.error('ETIMS API Response Error', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          url: error.config?.url,
        });
        return Promise.reject(error);
      },
    );
  }

  async submitInvoice(payload: EtimsInvoicePayload): Promise<EtimsResponse> {
    this.logger.log('Submitting invoice to ETIMS', {
      invoiceNumber: payload.invoiceNumber,
    });

    try {
      const response = await this.axiosInstance.post<EtimsResponse>(
        '/invoices/submit',
        payload,
      );

      this.logger.log('Invoice submitted successfully to ETIMS', {
        invoiceNumber: payload.invoiceNumber,
        etimsInvoiceId: response.data.etimsInvoiceId,
      });

      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError<EtimsResponse>;

      if (axiosError.response) {
        // KRA returned an error response
        const errorData = axiosError.response.data;
        this.logger.error('ETIMS API returned error', {
          status: axiosError.response.status,
          data: errorData,
        });

        return {
          success: false,
          errors: errorData.errors || [
            {
              code: `HTTP_${axiosError.response.status}`,
              message: axiosError.response.statusText || 'Unknown error',
            },
          ],
        };
      }

      // Network or other error
      this.logger.error('Failed to submit invoice to ETIMS', {
        message: axiosError.message,
        code: axiosError.code,
      });

      throw new BadRequestException(
        `Failed to submit invoice to ETIMS: ${axiosError.message}`,
      );
    }
  }

  async getInvoiceStatus(etimsInvoiceId: string): Promise<EtimsResponse> {
    this.logger.log('Getting invoice status from ETIMS', { etimsInvoiceId });

    try {
      const response = await this.axiosInstance.get<EtimsResponse>(
        `/invoices/${etimsInvoiceId}/status`,
      );

      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError<EtimsResponse>;

      this.logger.error('Failed to get invoice status from ETIMS', {
        etimsInvoiceId,
        message: axiosError.message,
        status: axiosError.response?.status,
      });

      return {
        success: false,
        errors: [
          {
            code: 'STATUS_CHECK_FAILED',
            message: axiosError.message || 'Failed to get invoice status',
          },
        ],
      };
    }
  }

  async validateInvoice(payload: EtimsInvoicePayload): Promise<{
    valid: boolean;
    errors?: string[];
  }> {
    this.logger.log('Validating invoice with ETIMS', {
      invoiceNumber: payload.invoiceNumber,
    });

    try {
      const response = await this.axiosInstance.post<{
        valid: boolean;
        errors?: string[];
      }>('/invoices/validate', payload);

      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;

      this.logger.error('Failed to validate invoice with ETIMS', {
        message: axiosError.message,
      });

      // Return validation errors from API if available
      if (axiosError.response?.data) {
        const errorData = axiosError.response.data as any;
        return {
          valid: false,
          errors: errorData.errors || [axiosError.message],
        };
      }

      return {
        valid: false,
        errors: [axiosError.message || 'Validation failed'],
      };
    }
  }
}

