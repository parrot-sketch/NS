import { Injectable } from '@nestjs/common';
import { StockOperationService } from './stock-operation.service';
import { StockQueryService } from './stock-query.service';
import { StockValidationService } from './stock-validation.service';
import { StockTransactionService } from './stock-transaction.service';
import type {
  IncreaseStockOptions,
  DecreaseStockOptions,
  ReserveStockOptions,
  AdjustStockOptions,
  StockOperationResult,
} from './stock-operation.service';
import type { StockAtLocation, StockSummary } from './stock-query.service';

/**
 * Main orchestrator service for stock operations
 * Provides unified interface for all stock-related operations
 * Delegates to specialized services for maintainability
 */
@Injectable()
export class StockService {
  constructor(
    private readonly operationService: StockOperationService,
    private readonly queryService: StockQueryService,
    private readonly validationService: StockValidationService,
    private readonly transactionService: StockTransactionService,
  ) {}

  // ==================== Stock Operations ====================

  /**
   * Increase stock at a location
   */
  async increaseStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: IncreaseStockOptions,
  ): Promise<StockOperationResult> {
    return this.operationService.increaseStock(productId, locationId, quantity, options);
  }

  /**
   * Decrease stock at a location
   */
  async decreaseStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: DecreaseStockOptions,
  ): Promise<StockOperationResult> {
    return this.operationService.decreaseStock(productId, locationId, quantity, options);
  }

  /**
   * Reserve stock (for sales orders)
   */
  async reserveStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: ReserveStockOptions,
  ): Promise<void> {
    return this.operationService.reserveStock(productId, locationId, quantity, options);
  }

  /**
   * Release reservation (cancel order)
   */
  async releaseReservation(
    productId: string,
    locationId: string,
    quantity: number,
    options: ReserveStockOptions,
  ): Promise<void> {
    return this.operationService.releaseReservation(productId, locationId, quantity, options);
  }

  /**
   * Adjust stock to a specific quantity
   */
  async adjustStock(
    productId: string,
    locationId: string,
    targetQuantity: number,
    options: AdjustStockOptions,
  ): Promise<StockOperationResult> {
    return this.operationService.adjustStock(productId, locationId, targetQuantity, options);
  }

  // ==================== Stock Queries ====================

  /**
   * Get stock for a product at a location
   */
  async getStockAtLocation(productId: string, locationId: string): Promise<StockAtLocation | null> {
    return this.queryService.getStockAtLocation(productId, locationId);
  }

  /**
   * Get available stock quantity
   */
  async getAvailableStock(productId: string, locationId: string): Promise<number> {
    return this.queryService.getAvailableStock(productId, locationId);
  }

  /**
   * Get reserved stock quantity
   */
  async getReservedStock(productId: string, locationId: string): Promise<number> {
    return this.queryService.getReservedStock(productId, locationId);
  }

  /**
   * Get stock summary for a product across all locations
   */
  async getStockSummary(productId: string): Promise<StockSummary> {
    return this.queryService.getStockSummary(productId);
  }

  /**
   * List stock for multiple products at a location
   */
  async listStockByLocation(locationId: string, productIds?: string[]): Promise<StockAtLocation[]> {
    return this.queryService.listStockByLocation(locationId, productIds);
  }

  /**
   * Check if product has stock at location
   */
  async hasStock(productId: string, locationId: string): Promise<boolean> {
    return this.queryService.hasStock(productId, locationId);
  }

  // ==================== Stock Validation ====================

  /**
   * Validate stock availability
   */
  async validateStockAvailability(
    productId: string,
    locationId: string,
    requiredQuantity: number,
  ) {
    return this.validationService.validateStockAvailability(productId, locationId, requiredQuantity);
  }

  /**
   * Validate stock operation
   */
  async validateStockOperation(
    locationId: string,
    productId: string,
    quantityChange: number,
    operation: 'receive' | 'adjustment' | 'sale' | 'dispatch' | 'transfer',
  ) {
    return this.validationService.validateStockOperation(locationId, productId, quantityChange, operation);
  }

  /**
   * Validate location
   */
  async validateLocation(locationId: string) {
    return this.validationService.validateLocation(locationId);
  }

  /**
   * Validate product
   */
  async validateProduct(productId: string) {
    return this.validationService.validateProduct(productId);
  }

  // ==================== Direct Service Access ====================

  /**
   * Get operation service (for advanced use cases)
   */
  getOperationService(): StockOperationService {
    return this.operationService;
  }

  /**
   * Get query service (for advanced use cases)
   */
  getQueryService(): StockQueryService {
    return this.queryService;
  }

  /**
   * Get validation service (for advanced use cases)
   */
  getValidationService(): StockValidationService {
    return this.validationService;
  }

  /**
   * Get transaction service (for advanced use cases)
   */
  getTransactionService(): StockTransactionService {
    return this.transactionService;
  }
}









