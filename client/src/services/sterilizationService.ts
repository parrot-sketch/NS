import { apiClient } from "@/lib/api/client";

export type SterilizationMethod = "STEAM" | "GAS" | "PLASMA" | "UV" | "CHEMICAL" | "OTHER";
export type SterilizationStatus = "NOT_REQUIRED" | "REQUIRED" | "STERILIZED" | "EXPIRED" | "FAILED";

export interface SterilizationEvent {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  lotId: string;
  lotNumber: string;
  locationId: string;
  locationName: string;
  method: SterilizationMethod;
  sterilizedAt: string;
  nextDueAt?: string | null;
  technicianId?: string | null;
  technicianName?: string | null;
  notes?: string | null;
  lotStatus: SterilizationStatus;
  lotLastSterilizedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SterilizationEventListResponse {
  items: SterilizationEvent[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SterilizationEventQuery {
  page?: number;
  limit?: number;
  productId?: string;
  lotId?: string;
  locationId?: string;
  method?: SterilizationMethod;
  dateFrom?: string;
  dateTo?: string;
}

export interface CreateSterilizationEventPayload {
  lotId: string;
  productId?: string;
  locationId?: string;
  method: SterilizationMethod;
  sterilizedAt?: string;
  nextDueAt?: string;
  notes?: string;
}

export const sterilizationService = {
  async getEvents(params?: SterilizationEventQuery): Promise<SterilizationEventListResponse> {
    return apiClient.get<SterilizationEventListResponse>("/sterilization/events", { params });
  },

  async logEvent(payload: CreateSterilizationEventPayload): Promise<SterilizationEvent> {
    return apiClient.post<SterilizationEvent>("/sterilization/events", payload);
  },
};



