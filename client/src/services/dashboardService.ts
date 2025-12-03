import { apiClient } from '@/lib/api/client';

export interface KPI {
  title: string;
  value: number | string;
  description?: string;
  trend?: {
    value: number;
    label: string;
    isPositive: boolean;
  };
  icon?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

export interface LowStockItem {
  productId: string;
  productName: string;
  productSku: string;
  currentStock: number;
  minStockLevel: number;
  deficit: number;
}

export interface RecentActivity {
  id: string;
  type: 'inventory' | 'sales' | 'purchase' | 'dispatch' | 'adjustment';
  title: string;
  description: string;
  timestamp: string;
  entityId?: string;
  entityUrl?: string;
  performedBy?: string;
}

export interface SalesOverview {
  todayRevenue: number;
  todayOrders: number;
  todayInvoices: number;
  pendingOrders: number;
  trendData: number[];
}

export interface PurchaseOverview {
  todayOrders: number;
  todayBills: number;
  pendingOrders: number;
  todayPayments: number;
  trendData: number[];
}

export interface InventoryOverview {
  totalValue: number;
  totalProducts: number;
  lowStockCount: number;
  recentAdjustments: number;
  lowStockItems: LowStockItem[];
}

export interface DashboardData {
  kpis: KPI[];
  inventory: InventoryOverview;
  sales: SalesOverview;
  purchases: PurchaseOverview;
  recentActivities: RecentActivity[];
}

export const dashboardService = {
  async getDashboardData(locationId?: string): Promise<DashboardData> {
    // apiClient.get() already returns response.data
    const params = locationId ? { locationId } : undefined;
    return await apiClient.get<DashboardData>('/dashboard', { params });
  },
};

