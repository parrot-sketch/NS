/**
 * Expense Service
 * API client for operating-expense tracking
 */

import { apiClient } from "@/lib/api/client";

export enum ExpenseCategory {
  OPERATING = "OPERATING",
  MEDICAL_SUPPLIES = "MEDICAL_SUPPLIES",
  UTILITIES = "UTILITIES",
  RENT = "RENT",
  SALARIES = "SALARIES",
  MAINTENANCE = "MAINTENANCE",
  TRANSPORTATION = "TRANSPORTATION",
  MARKETING = "MARKETING",
  INSURANCE = "INSURANCE",
  TAXES = "TAXES",
  PROFESSIONAL_SERVICES = "PROFESSIONAL_SERVICES",
  OTHER = "OTHER",
}

export enum ExpenseStatus {
  DRAFT = "DRAFT",
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  PAID = "PAID",
  CANCELLED = "CANCELLED",
}

export interface Expense {
  id: string;
  expenseNumber: string;
  locationId?: string;
  locationName?: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string; // ISO string
  description?: string;
  vendorId?: string;
  vendorName?: string;
  billId?: string;
  billNumber?: string;
  status: ExpenseStatus;
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  notes?: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateExpenseData {
  accountId: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  locationId?: string;
  vendorId?: string;
  billId?: string;
  description?: string;
  status?: ExpenseStatus;
  notes?: string;
  hasApproval?: boolean;
}

export interface UpdateExpenseData {
  accountId?: string;
  category?: ExpenseCategory;
  amount?: number;
  expenseDate?: string;
  locationId?: string;
  vendorId?: string;
  billId?: string;
  description?: string;
  status?: ExpenseStatus;
  notes?: string;
  hasApproval?: boolean;
}

export interface ExpenseQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ExpenseStatus;
  category?: ExpenseCategory;
  locationId?: string;
  accountId?: string;
  vendorId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ExpenseListResponse {
  items: Expense[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class ExpenseService {
  private readonly basePath = "/expenses";

  async getExpenses(params?: ExpenseQueryParams): Promise<ExpenseListResponse> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append("page", params.page.toString());
    if (params?.limit) queryParams.append("limit", params.limit.toString());
    if (params?.search) queryParams.append("search", params.search);
    if (params?.status) queryParams.append("status", params.status);
    if (params?.category) queryParams.append("category", params.category);
    if (params?.locationId) queryParams.append("locationId", params.locationId);
    if (params?.accountId) queryParams.append("accountId", params.accountId);
    if (params?.vendorId) queryParams.append("vendorId", params.vendorId);
    if (params?.dateFrom) queryParams.append("dateFrom", params.dateFrom);
    if (params?.dateTo) queryParams.append("dateTo", params.dateTo);
    if (params?.sortBy) queryParams.append("sortBy", params.sortBy);
    if (params?.sortOrder) queryParams.append("sortOrder", params.sortOrder);

    const queryString = queryParams.toString();
    const url = queryString ? `${this.basePath}?${queryString}` : this.basePath;

    return apiClient.get<ExpenseListResponse>(url);
  }

  async getExpenseById(id: string): Promise<Expense> {
    return apiClient.get<Expense>(`${this.basePath}/${id}`);
  }

  async createExpense(data: CreateExpenseData): Promise<Expense> {
    return apiClient.post<Expense>(this.basePath, data);
  }

  async updateExpense(id: string, data: UpdateExpenseData): Promise<Expense> {
    return apiClient.patch<Expense>(`${this.basePath}/${id}`, data);
  }

  async approveExpense(id: string): Promise<Expense> {
    return apiClient.patch<Expense>(`${this.basePath}/${id}/approve`, {});
  }

  async deleteExpense(id: string): Promise<void> {
    return apiClient.delete<void>(`${this.basePath}/${id}`);
  }
}

export const expenseService = new ExpenseService();



