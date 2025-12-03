/**
 * Analytics Service
 * API service for analytics and reporting
 */

import { apiClient } from "@/lib/api/client";
import type { InventoryAnalytics, ApiResponse } from "@/types";

export const analyticsService = {
  // Get inventory analytics
  async getInventoryAnalytics(): Promise<ApiResponse<InventoryAnalytics>> {
    return apiClient.get<ApiResponse<InventoryAnalytics>>("/analytics/inventory");
  },

  // Get category breakdown
  async getCategoryBreakdown(): Promise<
    ApiResponse<{ category: string; count: number; totalValue: number }[]>
  > {
    return apiClient.get("/analytics/categories");
  },

  // Get stock trends
  async getStockTrends(
    productId: string,
    days: number = 30
  ): Promise<ApiResponse<{ date: string; quantity: number }[]>> {
    return apiClient.get(`/analytics/trends/${productId}`, {
      params: { days },
    });
  },
};

