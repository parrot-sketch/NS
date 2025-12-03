import { apiClient } from "@/lib/api/client";
import type { ApiResponse, PaginatedResponse } from "@/types";

export interface Account {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  parentId?: string | null;
  parent?: Account | null;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export enum AccountType {
  ASSET = "ASSET",
  LIABILITY = "LIABILITY",
  REVENUE = "REVENUE",
  EXPENSE = "EXPENSE",
  EQUITY = "EQUITY",
}

export interface CreateAccountData {
  code: string;
  name: string;
  type: AccountType;
  parentId?: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateAccountData extends Partial<CreateAccountData> {}

export interface AccountQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: AccountType;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface AccountListResponse {
  items: Account[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class AccountService {
  private readonly basePath = "/accounts";

  async getAccounts(params?: AccountQueryParams): Promise<AccountListResponse> {
    const response = await apiClient.get<AccountListResponse | PaginatedResponse<Account>>(
      this.basePath,
      { params }
    );

    // Handle both response formats
    if ("items" in response) {
      return response;
    } else if ("data" in response && "pagination" in response) {
      // PaginatedResponse format
      return {
        items: response.data || [],
        total: response.pagination.total || 0,
        page: response.pagination.page || 1,
        limit: response.pagination.limit || 20,
        totalPages: response.pagination.totalPages || 1,
      };
    } else {
      // Fallback
      return {
        items: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };
    }
  }

  async getAccountById(id: string): Promise<Account> {
    return apiClient.get<Account>(`${this.basePath}/${id}`);
  }

  async getAccountsByType(type: AccountType): Promise<Account[]> {
    return apiClient.get<Account[]>(`${this.basePath}/by-type/${type}`);
  }

  async createAccount(data: CreateAccountData): Promise<Account> {
    return apiClient.post<Account>(this.basePath, data);
  }

  async updateAccount(id: string, data: UpdateAccountData): Promise<Account> {
    return apiClient.patch<Account>(`${this.basePath}/${id}`, data);
  }

  async deleteAccount(id: string): Promise<void> {
    return apiClient.delete<void>(`${this.basePath}/${id}`);
  }

  /**
   * Ensure all essential accounts exist (auto-setup)
   */
  async ensureEssentialAccounts(): Promise<{
    created: number;
    existing: number;
    accounts: Array<{ code: string; name: string; type: string }>;
  }> {
    return apiClient.post<{
      created: number;
      existing: number;
      accounts: Array<{ code: string; name: string; type: string }>;
    }>(`${this.basePath}/setup/ensure`);
  }

  /**
   * Get account setup status
   */
  async getSetupStatus(): Promise<{
    isComplete: boolean;
    totalRequired: number;
    totalExisting: number;
    missing: string[];
  }> {
    return apiClient.get<{
      isComplete: boolean;
      totalRequired: number;
      totalExisting: number;
      missing: string[];
    }>(`${this.basePath}/setup/status`);
  }
}

export const accountService = new AccountService();

