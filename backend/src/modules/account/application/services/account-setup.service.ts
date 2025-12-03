/**
 * Account Setup Service
 * Automatically creates essential accounts for medical inventory system
 * Ensures all required accounts exist for full system functionality
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { AccountType } from '@prisma/client';

export interface AccountSetupResult {
  created: number;
  existing: number;
  accounts: Array<{ code: string; name: string; type: AccountType }>;
}

@Injectable()
export class AccountSetupService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Essential accounts required for medical inventory system
   * Based on complete workflow analysis (Items, Purchases, Sales, Inventory, Reports)
   */
  private readonly ESSENTIAL_ACCOUNTS = [
    // ASSETS (1000-1999)
    {
      code: '1200',
      name: 'Inventory Asset',
      type: AccountType.ASSET,
      description: 'Current inventory value - tracks all inventory',
    },
    {
      code: '1210',
      name: 'Inventory Asset - Medications',
      type: AccountType.ASSET,
      description: 'Medication inventory value',
      parentCode: '1200',
    },
    {
      code: '1220',
      name: 'Inventory Asset - Medical Supplies',
      type: AccountType.ASSET,
      description: 'Medical supplies inventory value',
      parentCode: '1200',
    },
    {
      code: '1300',
      name: 'Accounts Receivable',
      type: AccountType.ASSET,
      description: 'Amounts owed by customers/patients',
    },
    {
      code: '1400',
      name: 'Cash',
      type: AccountType.ASSET,
      description: 'Cash and cash equivalents',
    },

    // LIABILITIES (2000-2999)
    {
      code: '2000',
      name: 'Accounts Payable',
      type: AccountType.LIABILITY,
      description: 'Amounts owed to suppliers/vendors',
    },

    // REVENUE (4000-4999)
    {
      code: '4000',
      name: 'Sales Revenue',
      type: AccountType.REVENUE,
      description: 'Revenue from product sales',
    },
    {
      code: '4100',
      name: 'Service Revenue',
      type: AccountType.REVENUE,
      description: 'Revenue from medical services',
    },
    {
      code: '4300',
      name: 'Insurance Reimbursements',
      type: AccountType.REVENUE,
      description: 'Revenue from insurance company payments',
    },

    // EXPENSES (5000-5999)
    {
      code: '5000',
      name: 'Cost of Goods Sold',
      type: AccountType.EXPENSE,
      description: 'Direct costs of products sold',
    },
    {
      code: '5100',
      name: 'Purchase Expenses',
      type: AccountType.EXPENSE,
      description: 'Expenses from purchasing inventory',
    },
    {
      code: '5200',
      name: 'Operating Expenses',
      type: AccountType.EXPENSE,
      description: 'General operating expenses',
    },
    {
      code: '5300',
      name: 'Medical Supplies Expense',
      type: AccountType.EXPENSE,
      description: 'Cost of medical supplies used internally',
    },
  ];

  /**
   * Ensure all essential accounts exist
   * Creates missing accounts automatically
   */
  async ensureEssentialAccounts(): Promise<AccountSetupResult> {
    const result: AccountSetupResult = {
      created: 0,
      existing: 0,
      accounts: [],
    };

    // First, ensure parent accounts exist before child accounts
    const sortedAccounts = [...this.ESSENTIAL_ACCOUNTS].sort((a, b) => {
      // Parent accounts first (no parentCode)
      if (!a.parentCode && b.parentCode) return -1;
      if (a.parentCode && !b.parentCode) return 1;
      return 0;
    });

    for (const accountData of sortedAccounts) {
      // Check if account exists
      const existing = await this.prisma.account.findUnique({
        where: { code: accountData.code },
      });

      if (existing) {
        result.existing++;
        result.accounts.push({
          code: accountData.code,
          name: accountData.name,
          type: accountData.type,
        });
        continue;
      }

      // Find parent account if specified
      let parentId: string | undefined;
      if (accountData.parentCode) {
        const parent = await this.prisma.account.findUnique({
          where: { code: accountData.parentCode },
          select: { id: true },
        });
        if (parent) {
          parentId = parent.id;
        }
      }

      // Create account
      await this.prisma.account.create({
        data: {
          code: accountData.code,
          name: accountData.name,
          type: accountData.type,
          description: accountData.description,
          parentId,
          isActive: true,
        },
      });

      result.created++;
      result.accounts.push({
        code: accountData.code,
        name: accountData.name,
        type: accountData.type,
      });
    }

    return result;
  }

  /**
   * Check if essential accounts are set up
   */
  async areEssentialAccountsSetup(): Promise<boolean> {
    const count = await this.prisma.account.count({
      where: {
        code: {
          in: this.ESSENTIAL_ACCOUNTS.map((a) => a.code),
        },
      },
    });

    return count >= this.ESSENTIAL_ACCOUNTS.length;
  }

  /**
   * Get setup status
   */
  async getSetupStatus(): Promise<{
    isComplete: boolean;
    totalRequired: number;
    totalExisting: number;
    missing: string[];
  }> {
    const existingAccounts = await this.prisma.account.findMany({
      where: {
        code: {
          in: this.ESSENTIAL_ACCOUNTS.map((a) => a.code),
        },
      },
      select: { code: true },
    });

    const existingCodes = new Set(existingAccounts.map((a) => a.code));
    const requiredCodes = this.ESSENTIAL_ACCOUNTS.map((a) => a.code);
    const missing = requiredCodes.filter((code) => !existingCodes.has(code));

    return {
      isComplete: missing.length === 0,
      totalRequired: this.ESSENTIAL_ACCOUNTS.length,
      totalExisting: existingAccounts.length,
      missing,
    };
  }
}
