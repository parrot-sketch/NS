/**
 * Purchase Receive Service
 * API client for Purchase Receive operations
 */

import { apiClient } from '@/lib/api/client';
import type { PaginatedResponse } from '@/types';

export enum ReceiveStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export interface PurchaseReceiveItem {
  id: string;
  receiveId: string;
  orderItemId: string;
  orderItem?: {
    id: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  } | null;
  productId: string;
  product?: {
    id: string;
    name: string;
    sku: string;
  } | null;
  quantityOrdered: number;
  quantityReceived: number;
  unitPrice: number;
  createdAt: string; // ISO date string from API
}

export interface PurchaseReceive {
  id: string;
  receiveNumber: string;
  orderId: string;
  order?: {
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
  } | null;
  status: ReceiveStatus;
  receiveDate: string; // ISO date string from API
  notes?: string | null;
  createdById: string;
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  createdAt: string; // ISO date string from API
  updatedAt: string; // ISO date string from API
  items: PurchaseReceiveItem[];
}

export interface CreateReceiveItemLotData {
  lotNumber: string;
  expiryDate?: string;
  quantity: number;
  manufacturerLotNumber?: string;
  serialNumbers?: string[];
}

export interface CreateReceiveItemData {
  orderItemId?: string;
  productId?: string;
  quantityReceived: number;
  locationId?: string;
  unitPrice?: number;
  unitCost?: number;
  lots?: CreateReceiveItemLotData[];
}

export interface CreateReceiveData {
  orderId?: string;
  locationId: string;
  receiveDate?: string;
  items: CreateReceiveItemData[];
  notes?: string;
}

export interface UpdateReceiveData {
  receiveDate?: string;
  status?: ReceiveStatus;
  notes?: string;
}

export interface ReceiveQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ReceiveStatus;
  orderId?: string;
  receiveDateFrom?: string;
  receiveDateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ReceiveListResponse extends PaginatedResponse<PurchaseReceive> {
  items: PurchaseReceive[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class ReceiveService {
  private readonly basePath = '/purchase-receives';

  /**
   * Get all purchase receives with pagination and filtering
   */
  async getReceives(
    params?: ReceiveQueryParams,
  ): Promise<ReceiveListResponse> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.orderId) queryParams.append('orderId', params.orderId);
    if (params?.receiveDateFrom) queryParams.append('receiveDateFrom', params.receiveDateFrom);
    if (params?.receiveDateTo) queryParams.append('receiveDateTo', params.receiveDateTo);
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);

    const queryString = queryParams.toString();
    const url = queryString ? `${this.basePath}?${queryString}` : this.basePath;

    return apiClient.get<ReceiveListResponse>(url);
  }

  /**
   * Get a single purchase receive by ID
   */
  async getReceiveById(id: string): Promise<PurchaseReceive> {
    return apiClient.get<PurchaseReceive>(`${this.basePath}/${id}`);
  }

  /**
   * Create a new purchase receive
   */
  async createReceive(data: CreateReceiveData): Promise<PurchaseReceive> {
    return apiClient.post<PurchaseReceive>(this.basePath, data);
  }

  /**
   * Update a purchase receive
   */
  async updateReceive(
    id: string,
    data: UpdateReceiveData,
  ): Promise<PurchaseReceive> {
    return apiClient.patch<PurchaseReceive>(`${this.basePath}/${id}`, data);
  }

  /**
   * Delete (cancel) a purchase receive
   */
  async deleteReceive(id: string): Promise<void> {
    return apiClient.delete<void>(`${this.basePath}/${id}`);
  }
}

export const receiveService = new ReceiveService();



