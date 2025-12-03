/**
 * Core Type Definitions
 * Centralized type definitions for the medical inventory management system
 */

// Common types
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

// Product/Inventory Types
export interface Product extends BaseEntity {
  name: string;
  sku: string;
  description?: string;
  category: ProductCategory;
  unit: string;
  unitPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  maxStockLevel: number;
  expiryDate?: string;
  batchNumber?: string;
  manufacturer?: string;
  status: ProductStatus;
}

export type ProductCategory =
  | "medication"
  | "medical_device"
  | "consumable"
  | "equipment"
  | "supply"
  | "other";

export type ProductStatus = "active" | "inactive" | "discontinued" | "expired";

// Supplier Types
export interface Supplier extends BaseEntity {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  status: SupplierStatus;
  rating?: number;
}

export type SupplierStatus = "active" | "inactive" | "suspended";

// Order Types
export interface Order extends BaseEntity {
  orderNumber: string;
  supplierId: string;
  supplier?: Supplier;
  items: OrderItem[];
  status: OrderStatus;
  orderDate: string;
  expectedDeliveryDate?: string;
  totalAmount: number;
  notes?: string;
}

export interface OrderItem {
  productId: string;
  product?: Product;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export type OrderStatus =
  | "pending"
  | "approved"
  | "ordered"
  | "in_transit"
  | "received"
  | "cancelled";

// Inventory Transaction Types
export interface InventoryTransaction extends BaseEntity {
  productId: string;
  product?: Product;
  type: TransactionType;
  quantity: number;
  reason?: string;
  referenceId?: string; // Order ID, Adjustment ID, etc.
  performedBy?: string;
}

export type TransactionType =
  | "inbound"
  | "outbound"
  | "adjustment"
  | "transfer"
  | "expired"
  | "damaged";

// Analytics Types
export interface InventoryAnalytics {
  totalProducts: number;
  lowStockItems: number;
  expiredItems: number;
  totalValue: number;
  categoryBreakdown: CategoryBreakdown[];
  recentTransactions: InventoryTransaction[];
}

export interface CategoryBreakdown {
  category: ProductCategory;
  count: number;
  totalValue: number;
}

// User/Auth Types
export type UserRole = "admin" | "manager" | "staff" | "viewer";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastLogin?: string | null;
  mfaEnabled?: boolean;
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Form Types
export interface FormErrors {
  [key: string]: string | undefined;
}

// Re-export auth types
export type {
  LoginCredentials,
  RegisterData,
  AuthResponse,
  Permission,
  PermissionSet,
  AuthState,
} from "./auth";

