/**
 * Clean Dashboard Component
 * Minimal, functional dashboard with real-time data
 */

"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks";
import { useDashboard } from "../hooks/useDashboard";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { 
  Package, 
  AlertTriangle, 
  ShoppingCart, 
  TrendingUp, 
  Activity,
  Truck,
  Plus,
  ArrowRight,
  DollarSign,
  FileText,
  Users,
  Box,
  MapPin,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { format } from "date-fns";

const iconMap: Record<string, any> = {
  Package,
  AlertTriangle,
  ShoppingCart,
  TrendingUp,
  Activity,
  Truck,
  DollarSign,
  FileText,
  Users,
  Box,
};

export default function Dashboard() {
  const router = useRouter();
  const NAV_DISABLED = false;
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  
  // Get locationId from URL params
  const locationIdFromUrl = searchParams.get("locationId") || undefined;
  const [selectedLocationId, setSelectedLocationId] = useState<string | undefined>(locationIdFromUrl);
  
  // Sync state with URL params when they change
  useEffect(() => {
    const urlLocationId = searchParams.get("locationId") || undefined;
    if (urlLocationId !== selectedLocationId) {
      setSelectedLocationId(urlLocationId);
    }
  }, [searchParams, selectedLocationId]);
  
  // Fetch locations list - Don't filter by isActive, get all locations
  const { locations, isLoading: locationsLoading, error: locationsError } = useLocations({ 
    autoFetch: true,
    initialParams: { limit: 100 } // Get all locations (not just active ones)
  });
  
  // Debug: Log locations to help troubleshoot
  if (process.env.NODE_ENV === 'development') {
    console.log('Dashboard locations:', { 
      count: locations.length, 
      locations: locations.map(l => ({ id: l.id, name: l.name, code: l.code, isActive: l.isActive })),
      loading: locationsLoading,
      error: locationsError
    });
  }
  
  // Get selected location name
  const selectedLocation = useMemo(() => {
    if (!selectedLocationId) return null;
    return locations.find(loc => loc.id === selectedLocationId);
  }, [selectedLocationId, locations]);
  
  // Fetch dashboard data with location filter
  const { data: dashboardData, isLoading, isFetching, error } = useDashboard(selectedLocationId);
  
  // Debounce timer ref for location changes
  const locationChangeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Handle location change - optimized for smooth transitions with debouncing
  const handleLocationChange = useCallback((newLocationId: string | undefined) => {
    // Clear any pending location change
    if (locationChangeTimeoutRef.current) {
      clearTimeout(locationChangeTimeoutRef.current);
    }
    
    // Optimistically update the UI immediately (for instant feedback)
    setSelectedLocationId(newLocationId);
    
    // Debounce the URL update and API call (prevents rapid API calls)
    locationChangeTimeoutRef.current = setTimeout(() => {
      // Update URL without navigation (no page reload)
      const params = new URLSearchParams(searchParams.toString());
      if (newLocationId) {
        params.set("locationId", newLocationId);
      } else {
        params.delete("locationId");
      }
      router.replace(`/?${params.toString()}`, { scroll: false });
    }, 300); // 300ms debounce - smooth but responsive
  }, [searchParams, router]);
  
  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (locationChangeTimeoutRef.current) {
        clearTimeout(locationChangeTimeoutRef.current);
      }
    };
  }, []);
  
  // Determine if we're transitioning (fetching new data while showing previous data)
  // This allows smooth transitions without flickering
  const isTransitioning = isFetching && !!dashboardData;

  // Show loading state while checking authentication
  if (isAuthLoading) {
    return (
      <div className="p-6">
        <div className="text-sm text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // If not authenticated, show message (API client will handle redirect)
  if (!isAuthenticated) {
    return (
      <div className="p-6">
        <div className="text-sm text-muted-foreground">
          Please log in to view the dashboard.
        </div>
      </div>
    );
  }

  // Only show error if it's not a network/auth error (those are handled silently)
  // Also handle server errors (5xx) gracefully
  const isNetworkError = (error as any)?.code?.includes('NETWORK') || (error as any)?.isNetworkError;
  const isAuthError = (error as any)?.response?.status === 401 || (error as any)?.response?.status === 403;
  const isServerError = (error as any)?.response?.status >= 500 && (error as any)?.response?.status < 600 || (error as any)?.isServerError;
  
  if (error && !isNetworkError && !isAuthError) {
    // For server errors, show a more helpful message
    if (isServerError) {
      return (
        <div className="p-6">
          <div className="rounded-lg border border-warning/20 bg-warning/10 p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              <div>
                <div className="text-sm font-medium text-foreground">
                  Server temporarily unavailable
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  The server is experiencing issues. Please try again in a moment. Your session is still active.
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
    
    return (
      <div className="p-6">
        <div className="text-sm text-destructive">
          Error loading dashboard: {error instanceof Error ? error.message : "Unknown error"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4">
      {/* Top toolbar: location filter + primary actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          {/* Location Selector */}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-info dark:text-info" />
              <span className="text-sm font-medium text-foreground">
                Filter by location
              </span>
            </div>
            <select
              value={selectedLocationId || ""}
              onChange={(e) => handleLocationChange(e.target.value || undefined)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 min-w-[220px] hover:border-primary/50"
              disabled={locationsLoading || locations.length === 0}
            >
              <option value="">All Locations</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name} {location.code ? `(${location.code})` : ""}
                </option>
              ))}
            </select>
            {locationsLoading && (
              <span className="text-xs text-muted-foreground">Loading locations...</span>
            )}
            {!locationsLoading && locations.length === 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">No locations found</span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    router.push("/inventory/locations/new");
                  }}
                >
                  Create Location
                </Button>
              </div>
            )}
          </div>

          {/* Location Badge */}
          {selectedLocation && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-info/10 dark:bg-info/10 px-3 py-1.5 text-xs font-semibold text-info dark:text-info border-2 border-info/20 dark:border-info/20 backdrop-blur-sm">
              <MapPin className="h-3 w-3" />
              Viewing: {selectedLocation.name}
            </span>
          )}
        </div>

        {/* Primary action */}
        <Button
          variant="primary"
          size="sm"
          className="self-start sm:self-auto"
          onClick={() => {
            router.push("/items/new");
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          New Item
        </Button>
      </div>

      {/* Loading Overlay - Only show on initial load, not during transitions */}
      {isLoading && !dashboardData && (
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading dashboard data...</div>
        </div>
      )}

      {/* Error State - Show error message if data contains error */}
      {dashboardData && dashboardData.kpis?.some(kpi => kpi.variant === 'danger' && kpi.title === 'Error') && (
        <div className="mb-4 flex items-center justify-center gap-2 rounded-lg border border-error/20 bg-error/5 px-4 py-2">
          <AlertTriangle className="h-4 w-4 text-error" />
          <span className="text-sm font-medium text-error">
            {dashboardData.kpis.find(kpi => kpi.variant === 'danger')?.description || 'Unable to load dashboard data'}
          </span>
        </div>
      )}

      {/* Transition Indicator - Subtle indicator when switching locations */}
      {isTransitioning && dashboardData && !dashboardData.kpis?.some(kpi => kpi.variant === 'danger') && (
        <div className="mb-4 flex items-center justify-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="h-2 w-2 animate-pulse rounded-full bg-primary"></div>
          <span className="text-xs font-medium text-primary">
            {selectedLocation ? `Updating data for ${selectedLocation.name}...` : 'Updating all locations data...'}
          </span>
        </div>
      )}

      {/* KPI Metrics - Enhanced with cards and visual hierarchy */}
      {dashboardData && !dashboardData.kpis?.some(kpi => kpi.variant === 'danger' && kpi.title === 'Error') && (
      <div className={cn(
        "grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6 transition-all duration-300",
        isTransitioning ? "opacity-70 pointer-events-none" : "opacity-100"
      )}>
        {dashboardData.kpis.map((kpi, index) => {
            const Icon = iconMap[kpi.icon || "Box"] || Box;
            const variantColors = {
              success: "bg-card/50 dark:bg-card/30 border-2 border-success/30 dark:border-success/40 text-success dark:text-success",
              warning: "bg-card/50 dark:bg-card/30 border-2 border-warning/30 dark:border-warning/40 text-warning dark:text-warning",
              danger: "bg-card/50 dark:bg-card/30 border-2 border-error/30 dark:border-error/40 text-error dark:text-error",
              info: "bg-card/50 dark:bg-card/30 border-2 border-info/30 dark:border-info/40 text-info dark:text-info",
              default: "bg-card/50 dark:bg-card/30 border-2 border-border/50",
            };
            const colorClass = variantColors[kpi.variant as keyof typeof variantColors] || variantColors.default;
            
            // Build navigation URL based on KPI title
            const handleCardClick = () => {
              const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
              
              switch (kpi.title) {
                case 'Total Inventory Value':
                  // Navigate to inventory with location filter if selected
                  const inventoryParams = new URLSearchParams();
                  if (selectedLocationId) {
                    inventoryParams.set('locationId', selectedLocationId);
                  }
                  router.push(`/inventory?${inventoryParams.toString()}`);
                  break;
                  
                case 'Low Stock Items':
                  // Navigate to inventory with low stock filter
                  const lowStockParams = new URLSearchParams();
                  lowStockParams.set('lowStock', 'true');
                  if (selectedLocationId) {
                    lowStockParams.set('locationId', selectedLocationId);
                  }
                  router.push(`/inventory?${lowStockParams.toString()}`);
                  break;
                  
                case 'Pending Orders':
                  // Navigate to sales orders with PENDING status
                  router.push('/sales/orders?status=PENDING');
                  break;
                  
                case 'Sales Today':
                  // Navigate to sales orders filtered by today's date
                  router.push(`/sales/orders?orderDateFrom=${today}&orderDateTo=${today}`);
                  break;
                  
                case 'Dispatches Today':
                  // Navigate to dispatches filtered by today's date
                  router.push(`/dispatch?dateFrom=${today}&dateTo=${today}`);
                  break;
                  
                case 'Recent Transactions':
                  // Navigate to inventory adjustments (recent transactions)
                  router.push('/inventory/adjustments');
                  break;
                  
                default:
                  // No navigation for unknown KPIs
                  break;
              }
            };
            
            return (
              <div 
                key={index} 
                onClick={handleCardClick}
                className={cn(
                  "group relative overflow-hidden rounded-xl border-2 p-4 transition-all hover:shadow-md hover:scale-[1.01] cursor-pointer backdrop-blur-sm",
                  "hover:border-opacity-60",
                  colorClass
                )}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardClick();
                  }
                }}
                aria-label={`View ${kpi.title}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {kpi.title}
                  </span>
                  <div className={cn(
                    "rounded-lg p-1.5 transition-all group-hover:scale-110 border",
                    kpi.variant === "success" && "bg-success/10 dark:bg-success/10 border-success/20 dark:border-success/20",
                    kpi.variant === "warning" && "bg-warning/10 dark:bg-warning/10 border-warning/20 dark:border-warning/20",
                    kpi.variant === "danger" && "bg-error/10 dark:bg-error/10 border-error/20 dark:border-error/20",
                    kpi.variant === "info" && "bg-info/10 dark:bg-info/10 border-info/20 dark:border-info/20",
                    !kpi.variant && "bg-primary/10 dark:bg-accent/10 border-primary/20 dark:border-accent/20"
                  )}>
                    <Icon className={cn(
                      "h-5 w-5 transition-all",
                      kpi.variant === "success" && "text-success dark:text-success",
                      kpi.variant === "warning" && "text-warning dark:text-warning",
                      kpi.variant === "danger" && "text-error dark:text-error",
                      kpi.variant === "info" && "text-info dark:text-info",
                      !kpi.variant && "text-primary dark:text-accent"
                    )} />
                  </div>
                </div>
                <div className={cn(
                  "text-2xl font-bold mb-1",
                  kpi.variant === "success" && "text-success dark:text-success",
                  kpi.variant === "warning" && "text-warning dark:text-warning",
                  kpi.variant === "danger" && "text-error dark:text-error",
                  kpi.variant === "info" && "text-info dark:text-info",
                  !kpi.variant && "text-foreground"
                )}>
                  {kpi.value}
                </div>
                {kpi.description && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {kpi.description}
                  </p>
                )}
              </div>
            );
          })}
      </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column - Inventory Status */}
        <div className="lg:col-span-2 space-y-8">
          {/* Inventory Status - Enhanced with card background */}
          <div className="space-y-4 rounded-xl border-2 border-info-300/20 dark:border-info-700/20 bg-card/40 dark:bg-card/20 backdrop-blur-sm p-4 sm:p-6 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-info-300/10 dark:border-info-700/10 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-info/10 dark:bg-info/10 p-3 border border-info/20 dark:border-info/20">
                  <Package className="h-5 w-5 text-info dark:text-info" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Inventory Status</h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-primary hover:text-primary/90 hover:bg-primary/10"
                onClick={() => {
                  if (NAV_DISABLED) return;
                  router.push("/inventory/adjustments");
                }}
              >
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
            
            <div className={cn(
              "grid grid-cols-3 gap-4 transition-all duration-300",
              isTransitioning ? "opacity-70" : "opacity-100"
            )}>
              <div className="rounded-xl bg-card/30 dark:bg-card/20 backdrop-blur-sm p-4 border-2 border-success/20 dark:border-success/30 hover:border-success/40 dark:hover:border-success/50 transition-all hover:scale-[1.02]">
                <div className="text-xs font-semibold text-success dark:text-success uppercase tracking-wider mb-2">Total Value</div>
                <div className="text-2xl font-bold text-success dark:text-success">
                  ${dashboardData?.inventory.totalValue.toLocaleString('en-US', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 2 
                  }) || '0.00'}
                </div>
              </div>
              <div className="rounded-xl bg-card/30 dark:bg-card/20 backdrop-blur-sm p-4 border-2 border-info/20 dark:border-info/30 hover:border-info/40 dark:hover:border-info/50 transition-all hover:scale-[1.02]">
                <div className="text-xs font-semibold text-info dark:text-info uppercase tracking-wider mb-2">Total Products</div>
                <div className="text-2xl font-bold text-info dark:text-info">
                  {dashboardData?.inventory.totalProducts || 0}
                </div>
              </div>
              <div                 className={cn(
                "rounded-xl p-4 border-2 backdrop-blur-sm transition-all hover:scale-[1.02]",
                (dashboardData?.inventory.lowStockCount || 0) > 0 
                  ? "bg-card/30 dark:bg-card/20 border-warning/20 dark:border-warning/30 hover:border-warning/40 dark:hover:border-warning/50" 
                  : "bg-card/30 dark:bg-card/20 border-border/30"
              )}>
                <div className={cn(
                  "text-xs font-semibold uppercase tracking-wider mb-2",
                  (dashboardData?.inventory.lowStockCount || 0) > 0 
                    ? "text-warning dark:text-warning"
                    : "text-muted-foreground"
                )}>
                  Low Stock
                </div>
                <div className={cn(
                  "text-2xl font-bold",
                  (dashboardData?.inventory.lowStockCount || 0) > 0 
                    ? "text-warning dark:text-warning" 
                    : "text-foreground"
                )}>
                  {dashboardData?.inventory.lowStockCount || 0}
                </div>
              </div>
            </div>

            {dashboardData?.inventory.lowStockItems && dashboardData.inventory.lowStockItems.length > 0 && (
              <div className="space-y-3 pt-6 mt-6 border-t border-[#1f1f1f] dark:border-border">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  <div className="text-sm font-semibold text-foreground">Low Stock Alerts</div>
                </div>
                <div className="space-y-2">
                  {dashboardData.inventory.lowStockItems.slice(0, 5).map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between py-3 px-4 rounded-lg border-l-4 border-warning/40 bg-warning/10 dark:bg-warning/10 transition-all group"
                    >
                      <div className="flex-1">
                        <div className="font-semibold text-sm text-foreground group-hover:text-warning dark:group-hover:text-warning transition-colors">
                          {item.productName}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          SKU: {item.productSku} • Stock: {item.currentStock} / {item.minStockLevel}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-warning dark:text-warning bg-warning/20 dark:bg-warning/20 px-3 py-1 rounded-full border border-warning/30 dark:border-warning/30">
                        -{item.deficit}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sales & Purchase Overview */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
            {/* Sales Overview - Enhanced */}
            <div className="space-y-4 rounded-xl border-2 border-success-300/20 dark:border-success-700/20 bg-card/40 dark:bg-card/20 backdrop-blur-sm p-4 sm:p-6 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-success-300/10 dark:border-success-700/10 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-success/10 dark:bg-success/10 p-3 border border-success/20 dark:border-success/20">
                    <TrendingUp className="h-5 w-5 text-success dark:text-success" />
                  </div>
                  <h2 className="text-xl font-bold text-foreground">Sales Overview</h2>
                </div>
              <Button
                variant="ghost"
                size="sm"
                disabled={NAV_DISABLED}
                className="text-success hover:text-success hover:bg-success/10 dark:hover:bg-success/10 disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={() => {
                  if (NAV_DISABLED) return;
                  router.push("/sales/orders");
                }}
              >
                  View All
                </Button>
              </div>
              
              <div className={cn(
                "space-y-3 transition-all duration-300",
                isTransitioning ? "opacity-70" : "opacity-100"
              )}>
              <div className="flex items-center justify-between p-4 rounded-xl border-2 border-success-300/20 dark:border-success-700/20 bg-card/30 dark:bg-card/15 backdrop-blur-sm hover:border-success-300/40 dark:hover:border-success-700/40 transition-all hover:scale-[1.01]">
                  <span className="text-sm font-semibold text-success dark:text-success">Today's Revenue</span>
                  <span className="text-xl font-bold text-success dark:text-success">
                    ${dashboardData?.sales.todayRevenue.toLocaleString('en-US', { 
                      minimumFractionDigits: 2, 
                      maximumFractionDigits: 2 
                    }) || '0.00'}
                  </span>
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-card/20 dark:bg-card/10 backdrop-blur-sm border-2 border-border/20 hover:border-border/40 transition-all hover:scale-[1.01]">
                  <span className="text-sm font-medium text-muted-foreground">Today's Orders</span>
                  <span className="text-lg font-bold text-foreground">{dashboardData?.sales.todayOrders || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-card/20 dark:bg-card/10 backdrop-blur-sm border-2 border-border/20 hover:border-border/40 transition-all hover:scale-[1.01]">
                  <span className="text-sm font-medium text-muted-foreground">Pending Orders</span>
                  <span className="text-lg font-bold text-foreground">{dashboardData?.sales.pendingOrders || 0}</span>
                </div>
              </div>
              {dashboardData?.sales.trendData && dashboardData.sales.trendData.length > 0 && (
                <div className={cn(
                  "mt-6 pt-4 border-t border-border transition-all duration-300",
                  isTransitioning ? "opacity-70" : "opacity-100"
                )}>
                  <div className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">7-Day Trend</div>
                  <div className="flex items-end gap-2 h-24 rounded-xl bg-card/20 dark:bg-card/10 backdrop-blur-sm p-3 border-2 border-border/20">
                    {dashboardData.sales.trendData.map((value, index) => {
                      const max = Math.max(...dashboardData.sales.trendData);
                      const height = max > 0 ? (value / max) * 100 : 0;
                      return (
                        <div
                          key={index}
                          className="flex-1 rounded-t-lg bg-success dark:bg-success hover:bg-success/90 dark:hover:bg-success/90 transition-all cursor-pointer shadow-sm hover:shadow-md hover:scale-105 relative group border-2 border-success/30 dark:border-success/30"
                          style={{ height: `${height}%`, minHeight: '8px' }}
                          title={`Day ${index + 1}: $${value.toFixed(2)}`}
                        >
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-success dark:bg-success text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none">
                            ${value.toFixed(2)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Purchase Overview - Enhanced */}
            <div className="space-y-4 rounded-xl border-2 border-warning-300/20 dark:border-warning-700/20 bg-card/40 dark:bg-card/20 backdrop-blur-sm p-4 sm:p-6 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-warning-300/10 dark:border-warning-700/10 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-warning/10 dark:bg-warning/10 p-3 border border-warning/20 dark:border-warning/20">
                    <ShoppingCart className="h-5 w-5 text-warning dark:text-warning" />
                  </div>
                  <h2 className="text-xl font-bold text-foreground">Purchase Overview</h2>
                </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-primary hover:text-primary/90 hover:bg-primary/10"
                onClick={() => {
                  if (NAV_DISABLED) return;
                  router.push("/purchases/orders");
                }}
              >
                  View All
                </Button>
              </div>
              
              <div className={cn(
                "space-y-3 transition-all duration-300",
                isTransitioning ? "opacity-70" : "opacity-100"
              )}>
                <div className="flex items-center justify-between p-4 rounded-xl border-2 border-info-300/20 dark:border-info-700/20 bg-card/30 dark:bg-card/15 backdrop-blur-sm hover:border-info-300/40 dark:hover:border-info-700/40 transition-all hover:scale-[1.01]">
                  <span className="text-sm font-semibold text-info dark:text-info">Today's Orders</span>
                  <span className="text-lg font-bold text-info dark:text-info">{dashboardData?.purchases.todayOrders || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-card/20 dark:bg-card/10 backdrop-blur-sm border-2 border-border/20 hover:border-border/40 transition-all hover:scale-[1.01]">
                  <span className="text-sm font-medium text-muted-foreground">Today's Bills</span>
                  <span className="text-lg font-bold text-foreground">{dashboardData?.purchases.todayBills || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-card/20 dark:bg-card/10 backdrop-blur-sm border-2 border-border/20 hover:border-border/40 transition-all hover:scale-[1.01]">
                  <span className="text-sm font-medium text-muted-foreground">Pending Orders</span>
                  <span className="text-lg font-bold text-foreground">{dashboardData?.purchases.pendingOrders || 0}</span>
                </div>
              </div>
              {dashboardData?.purchases.trendData && dashboardData.purchases.trendData.length > 0 && (
                <div className={cn(
                  "mt-6 pt-4 border-t border-border transition-all duration-300",
                  isTransitioning ? "opacity-70" : "opacity-100"
                )}>
                  <div className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">7-Day Trend</div>
                  <div className="flex items-end gap-2 h-24 rounded-xl bg-card/20 dark:bg-card/10 backdrop-blur-sm p-3 border-2 border-border/20">
                    {dashboardData.purchases.trendData.map((value, index) => {
                      const max = Math.max(...dashboardData.purchases.trendData);
                      const height = max > 0 ? (value / max) * 100 : 0;
                      return (
                        <div
                          key={index}
                          className="flex-1 rounded-t-lg bg-info dark:bg-info hover:bg-info/90 dark:hover:bg-info/90 transition-all cursor-pointer shadow-sm hover:shadow-md hover:scale-105 relative group border-2 border-info/30 dark:border-info/30"
                          style={{ height: `${height}%`, minHeight: '8px' }}
                          title={`Day ${index + 1}: $${value.toFixed(2)}`}
                        >
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-info dark:bg-info text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none">
                            ${value.toFixed(2)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Activities & Quick Actions */}
        <div className="space-y-6 lg:space-y-8">
          {/* Recent Activities - Enhanced */}
          <div className="space-y-4 rounded-xl border-2 border-accent-300/20 dark:border-accent-700/20 bg-card/40 dark:bg-card/20 backdrop-blur-sm p-4 sm:p-6 shadow-sm relative overflow-hidden">
            <div className="flex items-center gap-3 border-b border-accent-300/10 dark:border-accent-700/10 pb-4 mb-4">
              <div className="rounded-xl bg-accent/10 dark:bg-accent/10 p-3 border border-accent/20 dark:border-accent/20">
                <Activity className="h-5 w-5 text-accent dark:text-accent" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Recent Activities</h2>
            </div>
            
            {dashboardData?.recentActivities && dashboardData.recentActivities.length > 0 ? (
              <div className={cn(
                "space-y-3 max-h-[600px] overflow-y-auto transition-all duration-300",
                isTransitioning ? "opacity-70" : "opacity-100"
              )}>
                {dashboardData.recentActivities.map((activity) => {
                  const activityIcons: Record<string, any> = {
                    sales: TrendingUp,
                    purchase: ShoppingCart,
                    adjustment: Package,
                    dispatch: Truck,
                    inventory: Box,
                  };
                  const Icon = activityIcons[activity.type] || Activity;
                  const colors: Record<string, string> = {
                    sales: "text-green-600",
                    purchase: "text-blue-600",
                    adjustment: "text-purple-600",
                    dispatch: "text-orange-600",
                    inventory: "text-muted-foreground",
                  };
                  
                  return (
                    <div
                      key={activity.id}
                      className="flex items-start gap-3 py-3 px-4 rounded-xl border-l-4 hover:border-l-6 transition-all cursor-pointer group relative overflow-hidden bg-card/20 dark:bg-card/10 backdrop-blur-sm hover:bg-card/30 dark:hover:bg-card/20"
                      style={{
                        borderLeftColor: activity.type === "sales" ? "rgba(78, 205, 196, 0.4)" : 
                                        activity.type === "purchase" ? "rgba(0, 48, 73, 0.4)" : 
                                        activity.type === "adjustment" ? "rgba(247, 127, 0, 0.4)" : 
                                        activity.type === "dispatch" ? "rgba(252, 191, 73, 0.4)" : 
                                        "rgba(154, 140, 152, 0.3)"
                      }}
                      // Temporarily disable deep links while modules are refactored
                    >
                      <div className={cn(
                        "rounded-lg p-2 shrink-0 mt-0.5 border transition-all group-hover:scale-110",
                        activity.type === "sales" && "bg-success/10 dark:bg-success/10 border-success/20 dark:border-success/20",
                        activity.type === "purchase" && "bg-info/10 dark:bg-info/10 border-info/20 dark:border-info/20",
                        activity.type === "adjustment" && "bg-accent/10 dark:bg-accent/10 border-accent/20 dark:border-accent/20",
                        activity.type === "dispatch" && "bg-warning/10 dark:bg-warning/10 border-warning/20 dark:border-warning/20",
                        !colors[activity.type] && "bg-muted/30 border-border/30"
                      )}>
                        <Icon className={cn(
                          "h-4 w-4",
                          activity.type === "sales" && "text-success dark:text-success",
                          activity.type === "purchase" && "text-info dark:text-info",
                          activity.type === "adjustment" && "text-accent dark:text-accent",
                          activity.type === "dispatch" && "text-warning dark:text-warning",
                          !colors[activity.type] && (colors[activity.type] || colors.inventory)
                        )} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={cn(
                          "text-sm font-semibold transition-colors",
                          activity.type === "sales" && "text-success dark:text-success group-hover:text-success dark:group-hover:text-success",
                          activity.type === "purchase" && "text-info dark:text-info group-hover:text-info dark:group-hover:text-info",
                          activity.type === "adjustment" && "text-accent dark:text-accent group-hover:text-accent dark:group-hover:text-accent",
                          activity.type === "dispatch" && "text-warning-700 dark:text-warning-300 group-hover:text-warning-600 dark:group-hover:text-warning-400",
                          !colors[activity.type] && "text-foreground group-hover:text-primary-600 dark:group-hover:text-accent"
                        )}>
                          {activity.title}
                        </div>
                        <div className="text-xs text-muted-foreground truncate mt-0.5">
                          {activity.description}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1.5">
                          {format(new Date(activity.timestamp), "MMM dd, h:mm a")}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-sm text-muted-foreground">
                No recent activities
              </div>
            )}
          </div>

          {/* Quick Actions - Enhanced */}
          <div className="space-y-4 rounded-xl border-2 border-primary-300/20 dark:border-primary-700/20 bg-card/40 dark:bg-card/20 backdrop-blur-sm p-4 sm:p-6 shadow-sm relative overflow-hidden">
            <div className="border-b border-primary-300/10 dark:border-primary-700/10 pb-4 mb-4">
              <h2 className="text-xl font-bold text-foreground">Quick Actions</h2>
            </div>
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start border-2 border-success-300/20 dark:border-success-700/20 hover:border-success-400/40 dark:hover:border-success-600/40 bg-card/20 dark:bg-card/10 backdrop-blur-sm text-success-600 dark:text-success-400 hover:text-success-700 dark:hover:text-success-300 transition-all hover:scale-[1.01]"
                size="sm"
                onClick={() => {
                  if (NAV_DISABLED) return;
                  router.push("/sales/orders/new");
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Sales Order
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start border-2 border-warning-300/20 dark:border-warning-700/20 hover:border-warning-400/40 dark:hover:border-warning-600/40 bg-card/20 dark:bg-card/10 backdrop-blur-sm text-warning-600 dark:text-warning-400 hover:text-warning-700 dark:hover:text-warning-300 transition-all hover:scale-[1.01]"
                size="sm"
                onClick={() => {
                  if (NAV_DISABLED) return;
                  router.push("/purchases/orders/new");
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Purchase Order
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start border-2 border-info-300/20 dark:border-info-700/20 hover:border-info-400/40 dark:hover:border-info-600/40 bg-card/20 dark:bg-card/10 backdrop-blur-sm text-info-600 dark:text-info-400 hover:text-info-700 dark:hover:text-info-300 transition-all hover:scale-[1.01]"
                size="sm"
                onClick={() => {
                  if (NAV_DISABLED) return;
                  router.push("/dispatch/new");
                }}
              >
                <Truck className="mr-2 h-4 w-4" />
                Create Dispatch
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start border-2 border-accent-300/20 dark:border-accent-700/20 hover:border-accent-400/40 dark:hover:border-accent-600/40 bg-card/20 dark:bg-card/10 backdrop-blur-sm text-accent-600 dark:text-accent-400 hover:text-accent-700 dark:hover:text-accent-300 transition-all hover:scale-[1.01]"
                size="sm"
                onClick={() => {
                  if (NAV_DISABLED) return;
                  router.push("/inventory/adjustments/new");
                }}
              >
                <Package className="mr-2 h-4 w-4" />
                Create Adjustment
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
