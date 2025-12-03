import { apiClient } from '@/lib/api/client';

// ============================================
// Types & Interfaces
// ============================================

export type TransferStatus = 
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'SHIPPED'
  | 'IN_TRANSIT'
  | 'RECEIVED'
  | 'CANCELLED'
  | 'PARTIAL';

export interface LocationTransferItemLot {
  id: string;
  lotId: string;
  lotNumber: string;
  quantity: number;
  receivedQuantity: number;
}

export interface LocationTransferItem {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  receivedQuantity: number;
  unitCost?: number;
  totalCost?: number;
  notes?: string;
  lotItems: LocationTransferItemLot[];
  createdAt: string;
  updatedAt: string;
}

export interface LocationTransfer {
  id: string;
  transferNumber: string;
  sourceLocationId: string;
  sourceLocationName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  status: TransferStatus;
  requestedDate: string;
  requestedById: string;
  requestedByName: string;
  requestReason?: string;
  requestNotes?: string;
  requiresApproval: boolean;
  approvedDate?: string;
  approvedById?: string;
  approvedByName?: string;
  approvalNotes?: string;
  rejectedReason?: string;
  shippedDate?: string;
  shippedById?: string;
  shippedByName?: string;
  receivedDate?: string;
  receivedById?: string;
  receivedByName?: string;
  receivedNotes?: string;
  trackingNumber?: string;
  carrier?: string;
  estimatedArrival?: string;
  internalNotes?: string;
  items: LocationTransferItem[];
  createdAt: string;
  updatedAt: string;
}

export interface LocationTransferListResponse {
  data: LocationTransfer[]; // Backend returns 'data' not 'items'
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateLocationTransferItem {
  productId: string;
  quantity: number;
  notes?: string;
  lots?: Array<{
    lotId: string;
    quantity: number;
  }>;
}

export interface CreateLocationTransferData {
  sourceLocationId: string;
  destinationLocationId: string;
  items: CreateLocationTransferItem[];
  requiresApproval?: boolean;
  requestReason?: string;
  requestNotes?: string;
  trackingNumber?: string;
  carrier?: string;
  estimatedArrival?: string;
  internalNotes?: string;
}

export interface ApproveTransferData {
  approvalNotes?: string;
}

export interface RejectTransferData {
  rejectedReason?: string;
}

export interface ShipTransferData {
  shippedDate?: string;
  trackingNumber?: string;
  carrier?: string;
  estimatedArrival?: string;
}

export interface ReceiveTransferItem {
  transferItemId: string;
  receivedQuantity: number;
  lots?: Array<{
    transferItemLotId: string;
    receivedQuantity: number;
  }>;
}

export interface ReceiveTransferData {
  receivedDate: string;
  receivedNotes?: string;
  items: ReceiveTransferItem[];
}

export interface LocationTransferQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: TransferStatus;
  sourceLocationId?: string;
  destinationLocationId?: string;
  locationId?: string; // Filter by either source or destination
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ============================================
// Service
// ============================================

export const locationTransferService = {
  /**
   * Get list of location transfers
   */
  async getTransfers(params?: LocationTransferQueryParams): Promise<LocationTransferListResponse> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.sourceLocationId) queryParams.append('sourceLocationId', params.sourceLocationId);
    if (params?.destinationLocationId) queryParams.append('destinationLocationId', params.destinationLocationId);
    if (params?.locationId) queryParams.append('locationId', params.locationId);
    if (params?.dateFrom) queryParams.append('dateFrom', params.dateFrom);
    if (params?.dateTo) queryParams.append('dateTo', params.dateTo);
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);

    const url = `/location-transfers${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    
    try {
      const response = await apiClient.get<LocationTransferListResponse>(url);
      return response;
    } catch (error: any) {
      // Enhanced error logging for debugging
      let errorDetails: any = {};
      
      try {
        errorDetails = {
          url,
          baseUrl: (apiClient as any)?.client?.defaults?.baseURL || 'unknown',
          status: error?.response?.status || 'no status',
          statusText: error?.response?.statusText || 'no status text',
          message: error?.message || 'no message',
          code: error?.code || 'no code',
        };
        
        // Try to extract response data safely
        if (error?.response?.data) {
          try {
            errorDetails.responseData = typeof error.response.data === 'string' 
              ? error.response.data 
              : JSON.stringify(error.response.data);
          } catch (e) {
            errorDetails.responseData = 'Could not stringify response data';
          }
        }
        
        // Try to extract request config safely
        if (error?.config) {
          errorDetails.requestUrl = error.config.url || 'unknown';
          errorDetails.requestMethod = error.config.method || 'unknown';
        }
      } catch (logError) {
        errorDetails = {
          url,
          error: 'Failed to extract error details',
          logError: String(logError),
        };
      }
      
      console.error('Failed to fetch location transfers:', errorDetails);
      
      // Also log the raw error for debugging
      if (error) {
        console.error('Raw error:', {
          type: typeof error,
          constructor: error?.constructor?.name,
          keys: error ? Object.keys(error) : [],
          stringified: String(error),
        });
      }
      
      throw error;
    }
  },

  /**
   * Get single transfer by ID
   */
  async getTransfer(id: string): Promise<LocationTransfer> {
    return apiClient.get<LocationTransfer>(`/location-transfers/${id}`);
  },

  /**
   * Get in-transit inventory
   */
  async getInTransitInventory(locationId?: string): Promise<LocationTransfer[]> {
    const queryParams = new URLSearchParams();
    if (locationId) queryParams.append('locationId', locationId);
    
    return apiClient.get<LocationTransfer[]>(
      `/location-transfers/in-transit?${queryParams.toString()}`
    );
  },

  /**
   * Create a new transfer request
   */
  async createTransfer(data: CreateLocationTransferData): Promise<LocationTransfer> {
    return apiClient.post<LocationTransfer>('/location-transfers', data);
  },

  /**
   * Approve a transfer
   */
  async approveTransfer(id: string, data: ApproveTransferData): Promise<LocationTransfer> {
    return apiClient.patch<LocationTransfer>(
      `/location-transfers/${id}/approve`,
      data
    );
  },

  /**
   * Reject a transfer
   */
  async rejectTransfer(id: string, data: RejectTransferData): Promise<LocationTransfer> {
    return apiClient.patch<LocationTransfer>(
      `/location-transfers/${id}/reject`,
      data
    );
  },

  /**
   * Ship a transfer (decrease stock at source)
   */
  async shipTransfer(id: string, data: ShipTransferData): Promise<LocationTransfer> {
    return apiClient.patch<LocationTransfer>(
      `/location-transfers/${id}/ship`,
      data
    );
  },

  /**
   * Receive a transfer (increase stock at destination)
   */
  async receiveTransfer(id: string, data: ReceiveTransferData): Promise<LocationTransfer> {
    return apiClient.patch<LocationTransfer>(
      `/location-transfers/${id}/receive`,
      data
    );
  },

  /**
   * Cancel a transfer
   */
  async cancelTransfer(id: string): Promise<LocationTransfer> {
    return apiClient.patch<LocationTransfer>(
      `/location-transfers/${id}/cancel`
    );
  },
};

