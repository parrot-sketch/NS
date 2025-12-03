import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks';
import { dashboardService, type DashboardData } from '@/services/dashboardService';

const defaultDashboardData: DashboardData = {
  kpis: [],
  inventory: {
    totalValue: 0,
    totalProducts: 0,
    lowStockCount: 0,
    recentAdjustments: 0,
    lowStockItems: [],
  },
  sales: {
    todayRevenue: 0,
    todayOrders: 0,
    todayInvoices: 0,
    pendingOrders: 0,
    trendData: [],
  },
  purchases: {
    todayOrders: 0,
    todayBills: 0,
    pendingOrders: 0,
    todayPayments: 0,
    trendData: [],
  },
  recentActivities: [],
};

export function useDashboard(locationId?: string) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  return useQuery({
    queryKey: ['dashboard', locationId],
    queryFn: async () => {
      try {
        const data = await dashboardService.getDashboardData(locationId);
        // Ensure we always return a valid object
        if (!data || !data.kpis || data.kpis.length === 0) {
          return defaultDashboardData;
        }
        // Check if backend returned an error response (error KPI)
        const hasError = data.kpis.some(kpi => kpi.variant === 'danger' && kpi.title === 'Error');
        if (hasError) {
          // Backend returned an error - throw it so React Query can handle it properly
          throw new Error(data.kpis.find(kpi => kpi.variant === 'danger')?.description || 'Unable to load dashboard data');
        }
        return data;
      } catch (error: any) {
        // Don't log network/auth errors - they're handled by the API client
        const isNetworkError = error?.code === 'ERR_NETWORK' || error?.message === 'Network Error' || error?.isNetworkError;
        const isAuthError = error?.response?.status === 401 || error?.response?.status === 403 || error?.isAuthError;
        const isServerError = error?.response?.status >= 500 && error?.response?.status < 600 || error?.isServerError;
        const isClientError = error?.response?.status >= 400 && error?.response?.status < 500;
        
        if (isNetworkError || isAuthError) {
          // Return default data silently - API client will handle redirect
          return defaultDashboardData;
        }
        
        // For server errors (5xx), mark as server error and throw for retry
        if (isServerError) {
          (error as any).isServerError = true;
          console.warn('Server error loading dashboard - will retry:', error?.response?.status);
          throw error;
        }
        
        // For client errors (400-499), log and return default data
        if (isClientError) {
          console.error('Dashboard data fetch error:', error?.response?.data?.message || error?.message);
          return defaultDashboardData;
        }
        
        // For other errors, throw to trigger retry logic
        console.error('Dashboard data fetch error:', error);
        throw error;
      }
    },
    enabled: isAuthenticated && !isAuthLoading, // Only fetch if authenticated
    staleTime: 30 * 1000, // 30 seconds - data is fresh for 30s
    gcTime: 5 * 60 * 1000, // 5 minutes - keep in cache for 5 minutes
    refetchInterval: 60 * 1000, // Auto-refresh every minute
    // Keep previous data visible while fetching new data (smooth transitions)
    placeholderData: (previousData) => {
      // If we have previous data and it's not an error state, use it to prevent flickering
      // This ensures smooth transitions when switching locations
      if (previousData) {
        // Don't use error states as placeholder
        const hasError = previousData.kpis?.some(kpi => kpi.variant === 'danger' && kpi.title === 'Error');
        if (!hasError) {
          return previousData;
        }
      }
      return defaultDashboardData;
    },
    // Use placeholderData to keep previous data during refetch
    // This prevents UI from showing empty/default data while loading
    refetchOnWindowFocus: false, // Don't refetch on window focus to avoid interruptions
    retry: (failureCount, error: any) => {
      // Don't retry on 4xx errors (client errors)
      if (error?.response?.status >= 400 && error?.response?.status < 500) {
        return false;
      }
      // Don't retry on network errors
      if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error' || error?.isNetworkError) {
        return false;
      }
      // Retry server errors (5xx) up to 3 times with exponential backoff
      if (error?.response?.status >= 500 && error?.response?.status < 600 || error?.isServerError) {
        return failureCount < 3;
      }
      // Retry other errors up to 2 times
      return failureCount < 2;
    },
    retryDelay: (attemptIndex) => {
      // Exponential backoff: 1s, 2s, 4s
      return Math.min(1000 * 2 ** attemptIndex, 4000);
    },
  });
}

