/**
 * Application Constants
 * Centralized constants for the medical inventory management system
 */

// Product Categories
export const PRODUCT_CATEGORIES = [
  { value: "medication", label: "Medication" },
  { value: "medical_device", label: "Medical Device" },
  { value: "consumable", label: "Consumable" },
  { value: "equipment", label: "Equipment" },
  { value: "supply", label: "Supply" },
  { value: "other", label: "Other" },
] as const;

// Product Statuses
export const PRODUCT_STATUSES = [
  { value: "active", label: "Active", color: "success" },
  { value: "inactive", label: "Inactive", color: "default" },
  { value: "discontinued", label: "Discontinued", color: "warning" },
  { value: "expired", label: "Expired", color: "error" },
] as const;

// Order Statuses
export const ORDER_STATUSES = [
  { value: "pending", label: "Pending", color: "warning" },
  { value: "approved", label: "Approved", color: "info" },
  { value: "ordered", label: "Ordered", color: "info" },
  { value: "in_transit", label: "In Transit", color: "info" },
  { value: "received", label: "Received", color: "success" },
  { value: "cancelled", label: "Cancelled", color: "error" },
] as const;

// Transaction Types
export const TRANSACTION_TYPES = [
  { value: "inbound", label: "Inbound", color: "success" },
  { value: "outbound", label: "Outbound", color: "error" },
  { value: "adjustment", label: "Adjustment", color: "warning" },
  { value: "transfer", label: "Transfer", color: "info" },
  { value: "expired", label: "Expired", color: "error" },
  { value: "damaged", label: "Damaged", color: "error" },
] as const;

// User Roles
export const USER_ROLES = [
  { value: "admin", label: "Administrator", level: 4 },
  { value: "manager", label: "Manager", level: 3 },
  { value: "staff", label: "Staff", level: 2 },
  { value: "viewer", label: "Viewer", level: 1 },
] as const;

// Units
export const UNITS = [
  "piece",
  "box",
  "pack",
  "bottle",
  "vial",
  "unit",
  "kg",
  "g",
  "mg",
  "L",
  "mL",
] as const;

// Routes
export const ROUTES = {
  home: "/",
  inventory: "/inventory",
  products: "/products",
  suppliers: "/suppliers",
  orders: "/orders",
  analytics: "/analytics",
  settings: "/settings",
  auth: {
    login: "/auth/login",
    logout: "/auth/logout",
  },
} as const;

// Date Formats
export const DATE_FORMATS = {
  display: "MMM dd, yyyy",
  input: "yyyy-MM-dd",
  datetime: "MMM dd, yyyy HH:mm",
} as const;

