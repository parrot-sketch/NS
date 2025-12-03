import { apiClient } from '@/lib/api/client';

export interface InventoryAdjustmentItem {
  productId: string;
  locationId: string;
  quantityBefore: number;
  quantityAfter: number;
  reason?: string;
}

export interface CreateInventoryAdjustmentData {
  adjustmentDate: string;
  reason?: string;
  notes?: string;
  items: InventoryAdjustmentItem[];
  approvalCode?: string;
  hasApproval?: boolean;
}

export interface UpdateInventoryAdjustmentData {
  reason?: string;
  notes?: string;
}

export interface InventoryAdjustment {
  id: string;
  adjustmentNumber: string;
  adjustmentDate: string;
  reason?: string;
  notes?: string;
  createdById: string;
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  items: InventoryAdjustmentItem[];
  createdAt: string;
  updatedAt: string;
}

export interface InventoryAdjustmentItemResponse {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  locationId: string;
  locationName: string;
  quantityBefore: number;
  quantityAfter: number;
  quantityChange: number;
  reason?: string;
  createdAt: string;
}

export interface InventoryAdjustmentResponse {
  id: string;
  adjustmentNumber: string;
  adjustmentDate: string;
  reason?: string;
  notes?: string;
  createdById: string;
  createdByName: string;
  items: InventoryAdjustmentItemResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface InventoryAdjustmentListResponse {
  items: InventoryAdjustmentResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface InventoryAdjustmentQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  productId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const inventoryAdjustmentService = {
  /**
   * Get list of inventory adjustments
   */
  async getAdjustments(params?: InventoryAdjustmentQueryParams): Promise<InventoryAdjustmentListResponse> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.productId) queryParams.append('productId', params.productId);
    if (params?.dateFrom) queryParams.append('dateFrom', params.dateFrom);
    if (params?.dateTo) queryParams.append('dateTo', params.dateTo);
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);

    const queryString = queryParams.toString();
    const url = `/inventory-adjustments${queryString ? `?${queryString}` : ''}`;
    
    return apiClient.get<InventoryAdjustmentListResponse>(url);
  },

  /**
   * Get single inventory adjustment by ID
   */
  async getAdjustment(id: string): Promise<InventoryAdjustmentResponse> {
    return apiClient.get<InventoryAdjustmentResponse>(`/inventory-adjustments/${id}`);
  },

  /**
   * Create new inventory adjustment
   */
  async createAdjustment(data: CreateInventoryAdjustmentData): Promise<InventoryAdjustmentResponse> {
    return apiClient.post<InventoryAdjustmentResponse>('/inventory-adjustments', data);
  },

  /**
   * Update inventory adjustment
   */
  async updateAdjustment(id: string, data: UpdateInventoryAdjustmentData): Promise<InventoryAdjustmentResponse> {
    return apiClient.patch<InventoryAdjustmentResponse>(`/inventory-adjustments/${id}`, data);
  },

  /**
   * Delete inventory adjustment (reverses stock changes)
   */
  async deleteAdjustment(id: string): Promise<void> {
    return apiClient.delete(`/inventory-adjustments/${id}`);
  },
};

