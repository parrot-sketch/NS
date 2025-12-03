/**
 * Utility Functions
 * Reusable utility functions for the application
 */

/**
 * Format currency
 */
export function formatCurrency(amount: number, currency: string = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

/**
 * Format date
 */
export function formatDate(
  date: string | Date,
  format: "short" | "long" | "datetime" = "short"
): string {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: format === "short" ? "short" : "long",
    day: "numeric",
  };

  if (format === "datetime") {
    options.hour = "2-digit";
    options.minute = "2-digit";
  }

  return new Intl.DateTimeFormat("en-US", options).format(dateObj);
}

/**
 * Calculate days until expiry
 */
export function getDaysUntilExpiry(expiryDate: string | Date): number {
  const expiry = typeof expiryDate === "string" ? new Date(expiryDate) : expiryDate;
  const today = new Date();
  const diffTime = expiry.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Check if item is low stock
 */
export function isLowStock(
  currentStock: number,
  minStockLevel: number,
  threshold: number = 0.2
): boolean {
  return currentStock <= minStockLevel * (1 + threshold);
}

/**
 * Check if item is expired
 */
export function isExpired(expiryDate: string | Date): boolean {
  const expiry = typeof expiryDate === "string" ? new Date(expiryDate) : expiryDate;
  return expiry < new Date();
}

/**
 * Check if item is expiring soon
 */
export function isExpiringSoon(
  expiryDate: string | Date,
  warningDays: number = 30
): boolean {
  if (isExpired(expiryDate)) return false;
  const daysUntilExpiry = getDaysUntilExpiry(expiryDate);
  return daysUntilExpiry <= warningDays && daysUntilExpiry > 0;
}

/**
 * Generate SKU
 */
export function generateSKU(category: string, name: string): string {
  const categoryPrefix = category.substring(0, 3).toUpperCase();
  const namePrefix = name
    .substring(0, 3)
    .replace(/\s/g, "")
    .toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${categoryPrefix}-${namePrefix}-${random}`;
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Class names utility
 * Re-export from utils.ts which has the proper implementation
 */
export { cn } from "../utils";

/**
 * Tailwind color utilities
 * Helper functions for common color patterns
 */
export const twColors = {
  // Status colors
  success: "text-success-600 bg-success-50 border-success-200",
  error: "text-error-600 bg-error-50 border-error-200",
  warning: "text-warning-600 bg-warning-50 border-warning-200",
  info: "text-info-600 bg-info-50 border-info-200",
  
  // Status variants (for dark mode support)
  successDark: "dark:text-success-400 dark:bg-success-950 dark:border-success-800",
  errorDark: "dark:text-error-400 dark:bg-error-950 dark:border-error-800",
  warningDark: "dark:text-warning-400 dark:bg-warning-950 dark:border-warning-800",
  infoDark: "dark:text-info-400 dark:bg-info-950 dark:border-info-800",
} as const;

