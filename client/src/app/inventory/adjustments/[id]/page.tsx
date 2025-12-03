/**
 * Inventory Adjustment Details Page
 * Page for viewing inventory adjustment details
 */

"use client";

import { useParams, useRouter } from "next/navigation";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import type { BreadcrumbItem } from "@/components/layout/types";
import { useInventoryAdjustment } from "@/features/inventory-adjustments/hooks/useInventoryAdjustments";
import { format } from "date-fns";
import { Package, ArrowUp, ArrowDown, User, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

export default function InventoryAdjustmentDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { data: adjustment, isLoading, error } = useInventoryAdjustment(id);

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Inventory", href: "/inventory" },
    { label: "Adjustments", href: "/inventory/adjustments" },
    { label: adjustment?.adjustmentNumber || "Details" },
  ];

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-4">
          <div className="h-12 bg-muted animate-pulse rounded-lg" />
          <div className="h-64 bg-muted animate-pulse rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !adjustment) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
            {error instanceof Error ? error.message : "Adjustment not found"}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const netChange = adjustment.items?.reduce(
    (sum, item) => sum + item.quantityChange,
    0
  ) || 0;
  const isPositive = netChange > 0;

  return (
    <DashboardLayout>
      <ModuleHeader
        title={`Adjustment ${adjustment.adjustmentNumber}`}
        subtitle="Inventory adjustment details"
        breadcrumbs={breadcrumbs}
      />
      <div className="px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Summary Card */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  Adjustment Date
                </div>
                <div className="text-lg font-semibold">
                  {format(new Date(adjustment.adjustmentDate), "MMM dd, yyyy")}
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Package className="h-4 w-4" />
                  Items Adjusted
                </div>
                <div className="text-lg font-semibold">
                  {adjustment.items?.length || 0} item(s)
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {isPositive ? (
                    <ArrowUp className="h-4 w-4 text-success-600" />
                  ) : (
                    <ArrowDown className="h-4 w-4 text-error-600" />
                  )}
                  Net Change
                </div>
                <div className={cn(
                  "text-lg font-semibold",
                  isPositive ? "text-success-600" : "text-error-600"
                )}>
                  {isPositive ? "+" : ""}{netChange}
                </div>
              </div>
            </div>

            {adjustment.reason && (
              <div className="mt-6 pt-6 border-t border-border">
                <div className="text-sm text-muted-foreground mb-2">Reason</div>
                <div className="text-sm font-medium">{adjustment.reason}</div>
              </div>
            )}

            {adjustment.notes && (
              <div className="mt-4">
                <div className="text-sm text-muted-foreground mb-2">Notes</div>
                <div className="text-sm">{adjustment.notes}</div>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-border">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                Created by {adjustment.createdByName || "Unknown"} on{" "}
                {format(new Date(adjustment.createdAt), "MMM dd, yyyy 'at' h:mm a")}
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="rounded-lg border border-border bg-card shadow-soft">
            <div className="border-b border-border p-4">
              <h3 className="text-lg font-semibold">Adjustment Items</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      SKU
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Before
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      After
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Change
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Reason
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {adjustment.items?.map((item) => {
                    const isIncrease = item.quantityChange > 0;
                    return (
                      <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-medium">{item.productName}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-muted-foreground font-mono">
                            {item.productSku}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="font-medium">{item.quantityBefore}</div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="font-medium">{item.quantityAfter}</div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className={cn(
                            "flex items-center justify-end gap-1 font-semibold",
                            isIncrease ? "text-success-600" : "text-error-600"
                          )}>
                            {isIncrease ? (
                              <ArrowUp className="h-4 w-4" />
                            ) : (
                              <ArrowDown className="h-4 w-4" />
                            )}
                            {isIncrease ? "+" : ""}{item.quantityChange}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-muted-foreground">
                            {item.reason || "-"}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

