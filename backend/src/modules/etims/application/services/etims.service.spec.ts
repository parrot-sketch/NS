import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { EtimsService } from './etims.service';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { EtimsApiClientFactory } from '../../infrastructure/factories/etims-api-client.factory';
import { IEtimsApiClient } from '../../infrastructure/interfaces/etims-api-client.interface';
import { EtimsStatus } from '../../domain/entities/etims-status.enum';
import { EtimsResponse } from '../../domain/value-objects';

describe('EtimsService', () => {
  let service: EtimsService;
  let prismaService: PrismaService;
  let apiClient: jest.Mocked<IEtimsApiClient>;
  let apiClientFactory: jest.Mocked<EtimsApiClientFactory>;
  let configService: ConfigService;

  const mockInvoice = {
    id: 'invoice-1',
    invoiceNumber: 'INV-2024-001',
    customerId: 'customer-1',
    status: 'DRAFT',
    invoiceDate: new Date(),
    subtotal: 1000,
    totalAmount: 1160,
    etimsStatus: null,
    etimsRetryCount: 0,
    customer: {
      id: 'customer-1',
      displayName: 'Test Customer',
      companyName: 'Test Company',
      email: 'test@example.com',
      phone: '+254712345678',
      taxId: 'P123456789X',
    },
    items: [
      {
        id: 'item-1',
        productId: 'product-1',
        quantity: 10,
        unitPrice: 100,
        discount: 0,
        taxRate: 16,
        amount: 1160,
        description: 'Test Product',
        product: {
          id: 'product-1',
          sku: 'SKU-001',
          name: 'Test Product',
          unitPrice: 100,
        },
      },
    ],
    payments: [],
  };

  const mockEtimsResponse: EtimsResponse = {
    success: true,
    etimsInvoiceId: 'ETIMS-2024-001234',
    qrCode: 'QR-CODE-DATA',
    invoiceNumber: 'INV-2024-001',
    submittedAt: new Date().toISOString(),
    validatedAt: new Date().toISOString(),
  };

  beforeEach(async () => {
    // Create mock API client
    apiClient = {
      submitInvoice: jest.fn(),
      getInvoiceStatus: jest.fn(),
      validateInvoice: jest.fn(),
    };

    // Create mock factory
    apiClientFactory = {
      create: jest.fn().mockReturnValue(apiClient),
    } as any;

    // Create mock Prisma service
    prismaService = {
      invoice: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      etimsAuditLog: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
    } as any;

    // Create mock config service
    configService = {
      get: jest.fn().mockReturnValue({
        enabled: true,
        maxRetryCount: 5,
        retryDelay: 5000,
      }),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EtimsService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
        {
          provide: EtimsApiClientFactory,
          useValue: apiClientFactory,
        },
        {
          provide: ConfigService,
          useValue: configService,
        },
      ],
    }).compile();

    service = module.get<EtimsService>(EtimsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('submitInvoice', () => {
    it('should submit invoice successfully', async () => {
      // Arrange
      (prismaService.invoice.findUnique as jest.Mock).mockResolvedValue(mockInvoice);
      (apiClient.validateInvoice as jest.Mock).mockResolvedValue({ valid: true });
      (apiClient.submitInvoice as jest.Mock).mockResolvedValue(mockEtimsResponse);
      (prismaService.invoice.update as jest.Mock).mockResolvedValue({});
      (prismaService.etimsAuditLog.create as jest.Mock).mockResolvedValue({});

      // Act
      const result = await service.submitInvoice('invoice-1');

      // Assert
      expect(result).toEqual(mockEtimsResponse);
      expect(apiClient.submitInvoice).toHaveBeenCalledTimes(1);
      expect(prismaService.invoice.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException if invoice not found', async () => {
      // Arrange
      (prismaService.invoice.findUnique as jest.Mock).mockResolvedValue(null);

      // Act & Assert
      await expect(service.submitInvoice('non-existent')).rejects.toThrow(
        'Invoice with ID "non-existent" not found',
      );
    });

    it('should throw error if validation fails', async () => {
      // Arrange
      (prismaService.invoice.findUnique as jest.Mock).mockResolvedValue(mockInvoice);
      (apiClient.validateInvoice as jest.Mock).mockResolvedValue({
        valid: false,
        errors: ['Invalid customer tax ID'],
      });

      // Act & Assert
      await expect(service.submitInvoice('invoice-1')).rejects.toThrow(
        'Invoice validation failed',
      );
    });

    it('should throw error if ETIMS is disabled', async () => {
      // Arrange
      (configService.get as jest.Mock).mockReturnValue({
        enabled: false,
        maxRetryCount: 5,
        retryDelay: 5000,
      });

      // Act & Assert
      await expect(service.submitInvoice('invoice-1')).rejects.toThrow(
        'ETIMS integration is currently disabled',
      );
    });
  });

  describe('getInvoiceStatus', () => {
    it('should return invoice ETIMS status', async () => {
      // Arrange
      const invoiceWithStatus = {
        ...mockInvoice,
        etimsStatus: EtimsStatus.VALIDATED,
        etimsInvoiceId: 'ETIMS-2024-001234',
        etimsQrCode: 'QR-CODE',
        etimsSubmittedAt: new Date(),
        etimsValidatedAt: new Date(),
        etimsErrorMessage: null,
        etimsRetryCount: 0,
      };

      (prismaService.invoice.findUnique as jest.Mock).mockResolvedValue(invoiceWithStatus);

      // Act
      const result = await service.getInvoiceStatus('invoice-1');

      // Assert
      expect(result.etimsStatus).toBe(EtimsStatus.VALIDATED);
      expect(result.etimsInvoiceId).toBe('ETIMS-2024-001234');
    });
  });

  describe('retrySubmission', () => {
    it('should retry failed submission', async () => {
      // Arrange
      const failedInvoice = {
        ...mockInvoice,
        etimsStatus: EtimsStatus.FAILED,
        etimsRetryCount: 1,
      };

      (prismaService.invoice.findUnique as jest.Mock).mockResolvedValue(failedInvoice);
      (apiClient.validateInvoice as jest.Mock).mockResolvedValue({ valid: true });
      (apiClient.submitInvoice as jest.Mock).mockResolvedValue(mockEtimsResponse);
      (prismaService.invoice.update as jest.Mock).mockResolvedValue({});
      (prismaService.etimsAuditLog.create as jest.Mock).mockResolvedValue({});

      // Act
      const result = await service.retrySubmission('invoice-1');

      // Assert
      expect(result).toEqual(mockEtimsResponse);
      expect(apiClient.submitInvoice).toHaveBeenCalledTimes(1);
    });
  });
});

