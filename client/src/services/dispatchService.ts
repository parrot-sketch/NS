import { apiClient } from '@/lib/api/client';

export interface DispatchItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  description?: string;
  locationId?: string;
}

export interface CreateDispatchData {
  salesOrderId: string;
  sourceLocationId: string;
  status?: string;
  dispatchDate?: string;
  shippedDate?: string;
  carrier?: string;
  trackingNumber?: string;
  shippingMethod?: string;
  shippingCost?: number;
  deliveryAddress?: Record<string, any>;
  deliveryContact?: string;
  deliveryPhone?: string;
  items: DispatchItem[];
  notes?: string;
  internalNotes?: string;
}

export interface UpdateDispatchData extends Partial<CreateDispatchData> {}

export interface Dispatch {
  id: string;
  dispatchNumber: string;
  salesOrderId: string;
  salesOrderNumber: string;
  sourceLocationId?: string;
  sourceLocationName?: string;
  customerId: string;
  customerName: string;
  status: string;
  dispatchDate?: string;
  shippedDate?: string;
  deliveredDate?: string;
  carrier?: string;
  trackingNumber?: string;
  shippingMethod?: string;
  shippingCost?: number;
  deliveryAddress?: Record<string, any>;
  deliveryContact?: string;
  deliveryPhone?: string;
  notes?: string;
  internalNotes?: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    productSku: string;
    locationId?: string;
    locationName?: string;
    quantity: number;
    unitPrice: number;
    description?: string;
    createdAt: string;
  }>;
}

export interface DispatchListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  salesOrderId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface DispatchListResponse {
  items: Dispatch[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const dispatchService = {
  async createDispatch(data: CreateDispatchData): Promise<Dispatch> {
    // apiClient.post() already returns response.data
    return await apiClient.post<Dispatch>('/dispatches', data);
  },

  async getDispatches(params?: DispatchListParams): Promise<DispatchListResponse> {
    // apiClient.get() already returns response.data
    return await apiClient.get<DispatchListResponse>('/dispatches', { params });
  },

  async getDispatch(id: string): Promise<Dispatch> {
    // apiClient.get() already returns response.data
    return await apiClient.get<Dispatch>(`/dispatches/${id}`);
  },

  async updateDispatch(id: string, data: UpdateDispatchData): Promise<Dispatch> {
    // apiClient.patch() already returns response.data
    return await apiClient.patch<Dispatch>(`/dispatches/${id}`, data);
  },

  async updateDispatchStatus(id: string, status: string): Promise<Dispatch> {
    // apiClient.patch() already returns response.data
    return await apiClient.patch<Dispatch>(`/dispatches/${id}/status`, { status });
  },

  async deleteDispatch(id: string): Promise<void> {
    await apiClient.delete(`/dispatches/${id}`);
  },
};

