/**
 * Location Configuration Service
 * API service for location configuration management
 */

import { apiClient } from "@/lib/api/client";

export interface LocationConfiguration {
  id: string;
  locationId: string;
  allowNegativeStock: boolean;
  requireApprovalForAdjustments: boolean;
  autoReorderEnabled: boolean;
  reorderThreshold?: number;
  requiresTemperatureControl: boolean;
  temperatureRangeMin?: number;
  temperatureRangeMax?: number;
  requiresHumidityControl: boolean;
  humidityRangeMin?: number;
  humidityRangeMax?: number;
  requiresAccessCode: boolean;
  accessCode?: string;
  reportingEnabled: boolean;
  analyticsEnabled: boolean;
  customFields?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLocationConfigurationData {
  locationId: string;
  allowNegativeStock?: boolean;
  requireApprovalForAdjustments?: boolean;
  autoReorderEnabled?: boolean;
  reorderThreshold?: number;
  requiresTemperatureControl?: boolean;
  temperatureRangeMin?: number;
  temperatureRangeMax?: number;
  requiresHumidityControl?: boolean;
  humidityRangeMin?: number;
  humidityRangeMax?: number;
  requiresAccessCode?: boolean;
  accessCode?: string;
  reportingEnabled?: boolean;
  analyticsEnabled?: boolean;
  customFields?: Record<string, any>;
}

export interface UpdateLocationConfigurationData extends Partial<CreateLocationConfigurationData> {}

export const locationConfigurationService = {
  /**
   * Get configuration by location ID
   */
  async getByLocationId(locationId: string): Promise<LocationConfiguration | null> {
    return apiClient.get<LocationConfiguration | null>(
      `/location-configurations/location/${locationId}`
    );
  },

  /**
   * Get configuration by ID
   */
  async getById(id: string): Promise<LocationConfiguration> {
    return apiClient.get<LocationConfiguration>(`/location-configurations/${id}`);
  },

  /**
   * Create configuration for a location
   */
  async create(data: CreateLocationConfigurationData): Promise<LocationConfiguration> {
    return apiClient.post<LocationConfiguration>("/location-configurations", data);
  },

  /**
   * Update configuration by location ID
   */
  async update(
    locationId: string,
    data: UpdateLocationConfigurationData
  ): Promise<LocationConfiguration> {
    return apiClient.put<LocationConfiguration>(
      `/location-configurations/location/${locationId}`,
      data
    );
  },

  /**
   * Update configuration by configuration ID
   */
  async updateById(
    id: string,
    data: UpdateLocationConfigurationData
  ): Promise<LocationConfiguration> {
    return apiClient.patch<LocationConfiguration>(
      `/location-configurations/${id}`,
      data
    );
  },

  /**
   * Delete configuration for a location
   */
  async delete(locationId: string): Promise<void> {
    return apiClient.delete(`/location-configurations/location/${locationId}`);
  },
};

