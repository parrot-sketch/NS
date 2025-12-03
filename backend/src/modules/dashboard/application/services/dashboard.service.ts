import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import {
  DashboardResponseDto,
  KPIDto,
  LowStockItemDto,
  RecentActivityDto,
  SalesOverviewDto,
  InventoryOverviewDto,
  PurchaseOverviewDto,
} from '../../presentation/dtos/dashboard-response.dto';
import {
  SalesOrderStatus,
  OrderStatus,
  InvoiceStatus,
  BillStatus,
  Prisma,
  NotificationStatus,
  NotificationSeverity,
} from '@prisma/client';
import { NotificationService } from '../../../notification/application/services/notification.service';
import { NotificationEventType } from '../../../notification/domain/notification-types';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Get comprehensive dashboard data
   * @param locationId Optional location ID to filter data. If not provided, aggregates across all locations.
   * @param userId Optional user ID; when provided, low-stock notifications will be generated for this user.
   */
  async getDashboardData(locationId?: string, userId?: string): Promise<DashboardResponseDto> {
    try {
      const now = new Date();
      const startOfToday = new Date(now);
      startOfToday.setHours(0, 0, 0, 0);
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - 7);

      // Validate location if provided
      if (locationId) {
        try {
          const location = await this.prisma.location.findUnique({
            where: { id: locationId },
            select: { id: true, name: true, isActive: true },
          });
          if (!location) {
            throw new Error(`Location with ID "${locationId}" not found`);
          }
          if (!location.isActive) {
            throw new Error(`Location "${location.name}" is not active`);
          }
        } catch (error) {
          // If it's a Prisma error about invalid UUID format, provide better error message
          if (error instanceof Error && error.message.includes('Invalid')) {
            throw new Error(`Invalid location ID format: "${locationId}"`);
          }
          throw error;
        }
      }

      // Run all queries in parallel for performance
      // Wrap low stock query in promise to handle errors gracefully
      const lowStockProductsPromise = locationId
        ? this.prisma.$queryRaw<
            Array<{
              id: string;
              name: string;
              sku: string;
              stockQuantity: number;
              minStockLevel: number;
            }>
          >`
            SELECT 
              p.id,
              p.name,
              p.sku,
              COALESCE(SUM(il.quantity), 0)::int as "stockQuantity",
              COALESCE(p.min_stock_level, 0)::int as "minStockLevel"
            FROM products p
            LEFT JOIN inventory_locations il 
              ON p.id = il.product_id 
              AND il.quantity IS NOT NULL 
              AND il.location_id = ${locationId}
            WHERE p.status = 'ACTIVE' AND p.min_stock_level IS NOT NULL
            GROUP BY p.id, p.name, p.sku, p.min_stock_level
            HAVING 
              -- Require at least one inventory_location row at this location
              COUNT(il.id) > 0
              AND COALESCE(SUM(il.quantity), 0) <= COALESCE(p.min_stock_level, 0)
            ORDER BY (COALESCE(p.min_stock_level, 0) - COALESCE(SUM(il.quantity), 0)) DESC
            LIMIT 10
          `.catch((error) => {
            console.error('Error fetching low stock products:', error);
            return [];
          })
        : this.prisma.$queryRaw<
            Array<{
              id: string;
              name: string;
              sku: string;
              stockQuantity: number;
              minStockLevel: number;
            }>
          >`
            SELECT 
              p.id,
              p.name,
              p.sku,
              COALESCE(SUM(il.quantity), 0)::int as "stockQuantity",
              COALESCE(p.min_stock_level, 0)::int as "minStockLevel"
            FROM products p
            LEFT JOIN inventory_locations il 
              ON p.id = il.product_id 
              AND il.quantity IS NOT NULL
            WHERE p.status = 'ACTIVE' AND p.min_stock_level IS NOT NULL
            GROUP BY p.id, p.name, p.sku, p.min_stock_level
            HAVING 
              -- Require at least one inventory_location row globally
              COUNT(il.id) > 0
              AND COALESCE(SUM(il.quantity), 0) <= COALESCE(p.min_stock_level, 0)
            ORDER BY (COALESCE(p.min_stock_level, 0) - COALESCE(SUM(il.quantity), 0)) DESC
            LIMIT 10
          `.catch((error) => {
            console.error('Error fetching low stock products:', error);
            return [];
          });

      // Build location filter for queries
      const locationFilter = locationId ? { locationId } : undefined;
      const inventoryLocationFilter = locationId ? { locationId } : undefined;

      const [
        products,
        lowStockProducts,
        salesOrdersToday,
        salesOrdersPending,
        invoicesToday,
        invoicesTotal,
        purchaseOrdersToday,
        purchaseOrdersPending,
        billsToday,
        paymentsToday,
        dispatchesToday,
        adjustmentsRecent,
        transactionsRecent,
      ] = await Promise.all([
        // Products (count products that have inventory at this location, or all if no location filter)
        locationId
          ? this.prisma.product.count({
              where: {
                inventoryLocations: {
                  some: {
                    locationId: locationId,
                    quantity: { gt: 0 },
                  },
                },
              },
            })
          : this.prisma.product.count(),

        // Low stock products (using InventoryLocation aggregation)
        lowStockProductsPromise,

        // Sales orders today (filter by fulfillmentLocationId if location filter is set)
        this.prisma.salesOrder.count({
          where: {
            createdAt: { gte: startOfToday },
            ...(locationId ? { fulfillmentLocationId: locationId } : {}),
          },
        }),

        // Pending sales orders (filter by fulfillmentLocationId if location filter is set)
        this.prisma.salesOrder.count({
          where: {
            status: { in: [SalesOrderStatus.PENDING, SalesOrderStatus.CONFIRMED] },
            ...(locationId ? { fulfillmentLocationId: locationId } : {}),
          },
        }),

        // Invoices today (filter by locationId if location filter is set)
        this.prisma.invoice.count({
          where: {
            createdAt: { gte: startOfToday },
            ...(locationId ? { locationId: locationId } : {}),
          },
        }),

        // Today's sales revenue (filter by locationId if location filter is set)
        this.prisma.invoice.aggregate({
          _sum: {
            totalAmount: true,
          },
          where: {
            createdAt: { gte: startOfToday },
            status: { not: InvoiceStatus.CANCELLED },
            ...(locationId ? { locationId: locationId } : {}),
          },
        }),

        // Purchase orders today
        this.prisma.order.count({
          where: {
            createdAt: { gte: startOfToday },
          },
        }),

        // Pending purchase orders
        this.prisma.order.count({
          where: {
            status: { in: [OrderStatus.PENDING, OrderStatus.APPROVED] },
          },
        }),

        // Bills today (filter by locationId if location filter is set)
        this.prisma.bill.count({
          where: {
            createdAt: { gte: startOfToday },
            ...(locationId ? { locationId: locationId } : {}),
          },
        }),

        // Payments today
        this.prisma.payment.count({
          where: {
            createdAt: { gte: startOfToday },
          },
        }),

        // Dispatches today (filter by sourceLocationId if location filter is set)
        (async () => {
          try {
            return await this.prisma.dispatch.count({
              where: {
                createdAt: { gte: startOfToday },
                ...(locationId ? { sourceLocationId: locationId } : {}),
              },
            });
          } catch (error: any) {
            // If the column doesn't exist (migration not run), return 0
            if (error?.code === 'P2022' && error?.meta?.column?.includes('source_location_id')) {
              console.warn(
                'Dispatch sourceLocationId column not found, returning 0 for dispatches count',
              );
              return 0;
            }
            // If locationId is invalid, return 0 instead of throwing
            if (error?.code === 'P2023' || error?.message?.includes('Invalid')) {
              console.warn('Invalid locationId for dispatch query, returning 0');
              return 0;
            }
            throw error;
          }
        })(),

        // Recent adjustments (last 7 days, filter by locationId if location filter is set)
        // Note: locationId is on InventoryAdjustmentItem, not InventoryAdjustment
        this.prisma.inventoryAdjustment.count({
          where: {
            createdAt: { gte: startOfWeek },
            ...(locationId
              ? {
                  items: {
                    some: {
                      locationId: locationId,
                    },
                  },
                }
              : {}),
          },
        }),

        // Recent transactions (last 24 hours, filter by locationId if location filter is set)
        (async () => {
          try {
            return await this.prisma.inventoryTransaction.findMany({
              where: {
                createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
                ...(locationId ? { locationId: locationId } : {}),
              },
              take: 20,
              orderBy: { createdAt: 'desc' },
              include: {
                product: {
                  select: { id: true, name: true, sku: true },
                },
                performedBy: {
                  select: { id: true, firstName: true, lastName: true },
                },
              },
            });
          } catch (error: any) {
            // If locationId is invalid, return empty array instead of throwing
            if (error?.code === 'P2023' || error?.message?.includes('Invalid')) {
              console.warn(
                'Invalid locationId for inventory transaction query, returning empty array',
              );
              return [];
            }
            throw error;
          }
        })(),
      ]);

      // Generate low stock notifications for the current user (if provided).
      // This is best-effort: dashboard should never fail because notifications infrastructure is missing.
      if (userId && lowStockProducts && lowStockProducts.length > 0) {
        try {
          const productIds = lowStockProducts.map((p) => p.id);

          const existing = await this.prisma.notification.findMany({
            where: {
              userId,
              type: NotificationEventType.INVENTORY_LOW_STOCK,
              resource: 'Product',
              resourceId: { in: productIds },
              status: { not: NotificationStatus.ARCHIVED },
            },
            select: { resourceId: true },
          });

          const existingSet = new Set(existing.map((n) => n.resourceId));
          const toCreate = lowStockProducts.filter((p) => !existingSet.has(p.id));

          if (toCreate.length > 0) {
            await Promise.all(
              toCreate.map((p) =>
                this.notificationService
                  .createNotification({
                    userId,
                    type: NotificationEventType.INVENTORY_LOW_STOCK,
                    title: `Low stock: ${p.name} (${p.sku})`,
                    body: `Current stock is ${p.stockQuantity}, below minimum level of ${p.minStockLevel}.`,
                    severity: NotificationSeverity.WARNING,
                    resource: 'Product',
                    resourceId: p.id,
                    locationId: locationId || null,
                    metadata: {
                      stockQuantity: p.stockQuantity,
                      minStockLevel: p.minStockLevel,
                      locationId: locationId || null,
                    },
                  })
                  .catch((error) => {
                    console.error('Failed to create low stock notification for product', p.id, error);
                  }),
              ),
            );
          }
        } catch (err) {
          console.error('Error creating low stock notifications:', err);
        }
      }

      // Calculate inventory value (using InventoryLocation aggregation)
      let totalInventoryValue = 0;
      try {
        const inventoryValueResult = locationId
          ? await this.prisma.$queryRaw<Array<{ total: bigint }>>`
            SELECT COALESCE(SUM(il.quantity * p.unit_price), 0) as total
            FROM inventory_locations il
            INNER JOIN products p ON il.product_id = p.id
            WHERE p.status = 'ACTIVE' AND il.quantity IS NOT NULL AND il.quantity > 0
              AND il.location_id = ${locationId}
          `
          : await this.prisma.$queryRaw<Array<{ total: bigint }>>`
            SELECT COALESCE(SUM(il.quantity * p.unit_price), 0) as total
            FROM inventory_locations il
            INNER JOIN products p ON il.product_id = p.id
            WHERE p.status = 'ACTIVE' AND il.quantity IS NOT NULL AND il.quantity > 0
          `;
        totalInventoryValue = Number(inventoryValueResult[0]?.total || 0);
      } catch (error) {
        console.error('Error calculating inventory value:', error);
        totalInventoryValue = 0;
      }

      // Get sales trend (last 7 days)
      const salesTrend = await this.getSalesTrend(7, locationId);

      // Get purchase trend (last 7 days)
      const purchaseTrend = await this.getPurchaseTrend(7, locationId);

      // Get recent activities
      const recentActivities = await this.getRecentActivities(locationId);

      // Build KPIs
      const kpis: KPIDto[] = [
        {
          title: 'Total Inventory Value',
          value: `$${Number(totalInventoryValue).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          description: 'Current stock valuation',
          icon: 'Package',
          variant: 'default',
        },
        {
          title: 'Low Stock Items',
          value: lowStockProducts?.length || 0,
          description: 'Items below threshold',
          icon: 'AlertTriangle',
          variant: (lowStockProducts?.length || 0) > 0 ? 'warning' : 'success',
        },
        {
          title: 'Pending Orders',
          value: salesOrdersPending + purchaseOrdersPending,
          description: 'Orders awaiting action',
          icon: 'ShoppingCart',
          variant: 'info',
        },
        {
          title: 'Sales Today',
          value: `$${Number(invoicesTotal._sum.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          description: "Today's revenue",
          icon: 'TrendingUp',
          variant: 'success',
        },
        {
          title: 'Dispatches Today',
          value: dispatchesToday,
          description: "Today's dispatches",
          icon: 'Truck',
          variant: 'info',
        },
        {
          title: 'Recent Transactions',
          value: transactionsRecent.length,
          description: 'Last 24 hours',
          icon: 'Activity',
          variant: 'default',
        },
      ];

      // Build inventory overview
      const inventory: InventoryOverviewDto = {
        totalValue: Number(totalInventoryValue),
        totalProducts: products,
        lowStockCount: lowStockProducts?.length || 0,
        recentAdjustments: adjustmentsRecent,
        lowStockItems: (lowStockProducts || []).map((p) => ({
          productId: p.id,
          productName: p.name,
          productSku: p.sku,
          currentStock: Number(p.stockQuantity) || 0,
          minStockLevel: Number(p.minStockLevel) || 0,
          deficit: (Number(p.minStockLevel) || 0) - (Number(p.stockQuantity) || 0),
        })),
      };

      // Build sales overview
      const sales: SalesOverviewDto = {
        todayRevenue: Number(invoicesTotal._sum.totalAmount || 0),
        todayOrders: salesOrdersToday,
        todayInvoices: invoicesToday,
        pendingOrders: salesOrdersPending,
        trendData: salesTrend,
      };

      // Build purchase overview
      const purchases: PurchaseOverviewDto = {
        todayOrders: purchaseOrdersToday,
        todayBills: billsToday,
        pendingOrders: purchaseOrdersPending,
        todayPayments: paymentsToday,
        trendData: purchaseTrend,
      };

      return {
        kpis,
        inventory,
        sales,
        purchases,
        recentActivities,
      };
    } catch (error) {
      console.error('Error in getDashboardData:', error);
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      console.error('Error details:', JSON.stringify(error, Object.getOwnPropertyNames(error)));

      // Re-throw the error so NestJS can handle it properly with HTTP status codes
      // This allows the frontend to distinguish between different error types
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unable to load dashboard data');
    }
  }

  /**
   * Get sales trend data for last N days
   */
  private async getSalesTrend(days: number, locationId?: string): Promise<number[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const invoices = await this.prisma.invoice.findMany({
      where: {
        createdAt: { gte: startDate },
        status: { not: InvoiceStatus.CANCELLED },
        ...(locationId ? { locationId: locationId } : {}),
      },
      select: {
        totalAmount: true,
        createdAt: true,
      },
    });

    // Group by day
    const dailyTotals = new Map<string, number>();
    invoices.forEach((invoice) => {
      const date = invoice.createdAt.toISOString().split('T')[0];
      const current = dailyTotals.get(date) || 0;
      dailyTotals.set(date, current + Number(invoice.totalAmount));
    });

    // Fill in missing days with 0
    const trend: number[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      trend.push(dailyTotals.get(dateStr) || 0);
    }

    return trend;
  }

  /**
   * Get purchase trend data for last N days
   */
  private async getPurchaseTrend(days: number, locationId?: string): Promise<number[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const bills = await this.prisma.bill.findMany({
      where: {
        createdAt: { gte: startDate },
        status: { not: BillStatus.CANCELLED },
        ...(locationId ? { locationId: locationId } : {}),
      },
      select: {
        totalAmount: true,
        createdAt: true,
      },
    });

    // Group by day
    const dailyTotals = new Map<string, number>();
    bills.forEach((bill) => {
      const date = bill.createdAt.toISOString().split('T')[0];
      const current = dailyTotals.get(date) || 0;
      dailyTotals.set(date, current + Number(bill.totalAmount));
    });

    // Fill in missing days with 0
    const trend: number[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      trend.push(dailyTotals.get(dateStr) || 0);
    }

    return trend;
  }

  /**
   * Get recent activities across all modules
   */
  private async getRecentActivities(locationId?: string): Promise<RecentActivityDto[]> {
    const activities: RecentActivityDto[] = [];
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Get recent sales orders
    const recentSalesOrders = await this.prisma.salesOrder.findMany({
      where: {
        createdAt: { gte: last24Hours },
        ...(locationId ? { fulfillmentLocationId: locationId } : {}),
      },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { displayName: true } },
        createdBy: { select: { firstName: true, lastName: true } },
      },
    });

    recentSalesOrders.forEach((order) => {
      activities.push({
        id: order.id,
        type: 'sales',
        title: `Sales Order ${order.orderNumber}`,
        description: `Created for ${order.customer.displayName || 'Customer'}`,
        timestamp: order.createdAt,
        entityId: order.id,
        entityUrl: `/sales/orders/${order.id}`,
        performedBy: `${order.createdBy.firstName} ${order.createdBy.lastName}`,
      });
    });

    // Get recent purchase orders
    const recentPurchaseOrders = await this.prisma.order.findMany({
      where: { createdAt: { gte: last24Hours } },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        supplier: { select: { displayName: true } },
        createdBy: { select: { firstName: true, lastName: true } },
      },
    });

    recentPurchaseOrders.forEach((order) => {
      activities.push({
        id: order.id,
        type: 'purchase',
        title: `Purchase Order ${order.orderNumber}`,
        description: `Created for ${order.supplier.displayName || 'Supplier'}`,
        timestamp: order.createdAt,
        entityId: order.id,
        entityUrl: `/purchases/orders/${order.id}`,
        performedBy: `${order.createdBy.firstName} ${order.createdBy.lastName}`,
      });
    });

    // Get recent adjustments
    // Note: locationId is on InventoryAdjustmentItem, not InventoryAdjustment
    const recentAdjustments = await this.prisma.inventoryAdjustment.findMany({
      where: {
        createdAt: { gte: last24Hours },
        ...(locationId
          ? {
              items: {
                some: {
                  locationId: locationId,
                },
              },
            }
          : {}),
      },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: { firstName: true, lastName: true } },
        items: { take: 1, include: { product: { select: { name: true } } } },
      },
    });

    recentAdjustments.forEach((adj) => {
      activities.push({
        id: adj.id,
        type: 'adjustment',
        title: `Adjustment ${adj.adjustmentNumber}`,
        description: adj.items[0]
          ? `Adjusted ${adj.items[0].product.name}`
          : 'Inventory adjustment',
        timestamp: adj.createdAt,
        entityId: adj.id,
        entityUrl: `/inventory/adjustments/${adj.id}`,
        performedBy: `${adj.createdBy.firstName} ${adj.createdBy.lastName}`,
      });
    });

    // Get recent dispatches (handle case where sourceLocationId column might not exist)
    let recentDispatches = [];
    try {
      recentDispatches = await this.prisma.dispatch.findMany({
        where: {
          createdAt: { gte: last24Hours },
          ...(locationId ? { sourceLocationId: locationId } : {}),
        },
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          dispatchNumber: true,
          createdAt: true,
          createdBy: { select: { firstName: true, lastName: true } },
          salesOrder: { select: { orderNumber: true } },
        },
      });
    } catch (error: any) {
      // If the column doesn't exist (migration not run), skip dispatches
      if (error?.code === 'P2022' && error?.meta?.column?.includes('source_location_id')) {
        console.warn('Dispatch sourceLocationId column not found, skipping recent dispatches');
        recentDispatches = [];
      } else {
        throw error;
      }
    }

    recentDispatches.forEach((dispatch) => {
      activities.push({
        id: dispatch.id,
        type: 'dispatch',
        title: `Dispatch ${dispatch.dispatchNumber}`,
        description: `For Sales Order ${dispatch.salesOrder.orderNumber}`,
        timestamp: dispatch.createdAt,
        entityId: dispatch.id,
        entityUrl: `/dispatch/${dispatch.id}`,
        performedBy: `${dispatch.createdBy.firstName} ${dispatch.createdBy.lastName}`,
      });
    });

    // Sort by timestamp and return top 20
    return activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 20);
  }
}
