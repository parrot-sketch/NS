/**
 * Application Configuration
 * Centralized configuration for the medical inventory management system
 */

export const config = {
  app: {
    name: "Medical Inventory Management System",
    version: "1.0.0",
    environment: process.env.NODE_ENV || "development",
  },
  api: {
    baseUrl: (() => {
      const url = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001/api";
      // Ensure base URL ends with /api
      if (!url.endsWith('/api')) {
        return url.endsWith('/') ? `${url}api` : `${url}/api`;
      }
      return url;
    })(),
    timeout: 30000, // 30 seconds
  },
  pagination: {
    defaultPageSize: 20,
    pageSizeOptions: [10, 20, 50, 100],
  },
  inventory: {
    lowStockThreshold: 0.2, // 20% of max stock level
    expiryWarningDays: 30, // Warn 30 days before expiry
  },
  features: {
    enableAnalytics: true,
    enableNotifications: true,
    enableAuditLog: true,
  },
} as const;

export type Config = typeof config;

