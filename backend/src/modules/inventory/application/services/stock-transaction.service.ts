import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { TransactionType } from '@prisma/client';

export interface CreateTransactionOptions {
  productId: string;
  locationId: string;
  type: TransactionType;
  quantity: number;
  reason: string;
  referenceId?: string;
  performedById: string;
}

/**
 * Service for managing inventory transactions
 * Centralizes transaction creation for audit trail
 */
@Injectable()
export class StockTransactionService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create an inventory transaction
   */
  async createTransaction(options: CreateTransactionOptions): Promise<void> {
    await this.prisma.inventoryTransaction.create({
      data: {
        productId: options.productId,
        locationId: options.locationId,
        type: options.type,
        quantity: options.quantity,
        reason: options.reason,
        referenceId: options.referenceId,
        performedById: options.performedById,
      },
    });
  }

  /**
   * Create multiple transactions in a batch
   */
  async createTransactions(transactions: CreateTransactionOptions[]): Promise<void> {
    await Promise.all(transactions.map((tx) => this.createTransaction(tx)));
  }
}

