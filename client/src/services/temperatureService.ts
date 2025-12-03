import { apiClient } from "@/lib/api/client";

export type TemperatureSource = "MANUAL" | "SENSOR" | "IMPORTED";
export type TemperatureUnit = "CELSIUS" | "FAHRENHEIT";

export interface TemperatureReading {
  id: string;
  locationId: string;
  locationName: string;
  recordedAt: string;
  temperature: number;
  unit: TemperatureUnit;
  humidity?: number | null;
  source: TemperatureSource;
  notes?: string | null;
  createdAt: string;
}

export interface TemperatureReadingListResponse {
  items: TemperatureReading[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TemperatureQueryParams {
  page?: number;
  limit?: number;
  locationId?: string;
  source?: TemperatureSource;
  dateFrom?: string;
  dateTo?: string;
}

export interface CreateTemperatureReadingPayload {
  locationId: string;
  temperature: number;
  unit?: TemperatureUnit;
  humidity?: number;
  recordedAt?: string;
  source?: TemperatureSource;
  notes?: string;
}

export const temperatureService = {
  async getReadings(params?: TemperatureQueryParams): Promise<TemperatureReadingListResponse> {
    return apiClient.get<TemperatureReadingListResponse>("/temperature-readings", { params });
  },

  async recordReading(payload: CreateTemperatureReadingPayload): Promise<TemperatureReading> {
    return apiClient.post<TemperatureReading>("/temperature-readings", payload);
  },
};



