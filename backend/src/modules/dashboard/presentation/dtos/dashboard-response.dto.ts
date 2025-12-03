import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class KPIDto {
  @ApiProperty({ description: 'KPI title' })
  title!: string;

  @ApiProperty({ description: 'KPI value' })
  value!: number | string;

  @ApiPropertyOptional({ description: 'KPI description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Trend value (positive or negative)' })
  trend?: {
    value: number;
    label: string;
    isPositive: boolean;
  };

  @ApiPropertyOptional({ description: 'Icon name' })
  icon?: string;

  @ApiPropertyOptional({ description: 'Variant color' })
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

export class LowStockItemDto {
  @ApiProperty({ description: 'Product ID' })
  productId!: string;

  @ApiProperty({ description: 'Product name' })
  productName!: string;

  @ApiProperty({ description: 'Product SKU' })
  productSku!: string;

  @ApiProperty({ description: 'Current stock quantity' })
  currentStock!: number;

  @ApiProperty({ description: 'Minimum stock level' })
  minStockLevel!: number;

  @ApiProperty({ description: 'Stock deficit' })
  deficit!: number;
}

export class RecentActivityDto {
  @ApiProperty({ description: 'Activity ID' })
  id!: string;

  @ApiProperty({ description: 'Activity type' })
  type!: 'inventory' | 'sales' | 'purchase' | 'dispatch' | 'adjustment';

  @ApiProperty({ description: 'Activity title' })
  title!: string;

  @ApiProperty({ description: 'Activity description' })
  description!: string;

  @ApiProperty({ description: 'Activity timestamp' })
  timestamp!: Date;

  @ApiPropertyOptional({ description: 'Related entity ID' })
  entityId?: string;

  @ApiPropertyOptional({ description: 'Related entity URL' })
  entityUrl?: string;

  @ApiPropertyOptional({ description: 'User who performed the action' })
  performedBy?: string;
}

export class SalesOverviewDto {
  @ApiProperty({ description: "Today's sales revenue" })
  todayRevenue!: number;

  @ApiProperty({ description: "Today's orders count" })
  todayOrders!: number;

  @ApiProperty({ description: "Today's invoices count" })
  todayInvoices!: number;

  @ApiProperty({ description: 'Pending sales orders count' })
  pendingOrders!: number;

  @ApiProperty({ description: 'Sales trend data (last 7 days)', type: [Number] })
  trendData!: number[];
}

export class PurchaseOverviewDto {
  @ApiProperty({ description: "Today's purchase orders count" })
  todayOrders!: number;

  @ApiProperty({ description: "Today's bills count" })
  todayBills!: number;

  @ApiProperty({ description: 'Pending purchase orders count' })
  pendingOrders!: number;

  @ApiProperty({ description: "Today's payments count" })
  todayPayments!: number;

  @ApiProperty({ description: 'Purchase trend data (last 7 days)', type: [Number] })
  trendData!: number[];
}

export class InventoryOverviewDto {
  @ApiProperty({ description: 'Total inventory value' })
  totalValue!: number;

  @ApiProperty({ description: 'Total products count' })
  totalProducts!: number;

  @ApiProperty({ description: 'Low stock items count' })
  lowStockCount!: number;

  @ApiProperty({ description: 'Recent adjustments count (last 7 days)' })
  recentAdjustments!: number;

  @ApiProperty({ description: 'Low stock items', type: [LowStockItemDto] })
  lowStockItems!: LowStockItemDto[];
}

export class DashboardResponseDto {
  @ApiProperty({ description: 'KPIs', type: [KPIDto] })
  kpis!: KPIDto[];

  @ApiProperty({ description: 'Inventory overview' })
  inventory!: InventoryOverviewDto;

  @ApiProperty({ description: 'Sales overview' })
  sales!: SalesOverviewDto;

  @ApiProperty({ description: 'Purchase overview' })
  purchases!: PurchaseOverviewDto;

  @ApiProperty({ description: 'Recent activities', type: [RecentActivityDto] })
  recentActivities!: RecentActivityDto[];
}
