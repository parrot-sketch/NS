/**
 * useLocations Hook
 * Hook for managing locations with pagination, filtering, and sorting
 */

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  locationService,
  type Location,
  type CreateLocationData,
  type UpdateLocationData,
  type LocationQueryParams,
  type LocationType,
} from "@/services/locationService";

export interface UseLocationsOptions {
  autoFetch?: boolean;
  initialParams?: LocationQueryParams;
}

export function useLocations(options: UseLocationsOptions = {}) {
  const { autoFetch = false, initialParams = {} } = options;
  const queryClient = useQueryClient();

  // State
  const [page, setPage] = useState(initialParams.page ?? 1);
  const [limit, setLimit] = useState(initialParams.limit ?? 20);
  const [search, setSearch] = useState(initialParams.search ?? "");
  const [type, setType] = useState<LocationType | undefined>(initialParams.type);
  const [isActive, setIsActive] = useState<boolean | undefined>(initialParams.isActive);
  const [isDefault, setIsDefault] = useState<boolean | undefined>(initialParams.isDefault);
  const [sortBy, setSortBy] = useState(initialParams.sortBy ?? "createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(initialParams.sortOrder ?? "desc");

  // Build query params
  const queryParams: LocationQueryParams = {
    page,
    limit,
    ...(search && { search }),
    ...(type && { type }),
    ...(isActive !== undefined && { isActive }),
    ...(isDefault !== undefined && { isDefault }),
    sortBy,
    sortOrder,
  };

  // Fetch locations
  const {
    data: locationsData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["locations", queryParams],
    queryFn: async () => {
      const response = await locationService.getAll(queryParams);
      
      // Backend returns LocationListResponseDto directly: { data: Location[], total, page, limit, totalPages }
      // apiClient.get() returns response.data, which is already LocationListResponseDto
      // locationService.getAll() is typed as ApiResponse<LocationListResponseDto>, but backend doesn't wrap it
      // So response is actually LocationListResponseDto directly
      
      // Check if response is already the correct structure
      if (response && typeof response === 'object' && 'data' in response && Array.isArray(response.data)) {
        // This is LocationListResponseDto: { data: Location[], total, page, limit, totalPages }
        return response as any;
      }
      
      // If response has nested data (double-wrapped), unwrap it
      if (response && typeof response === 'object' && 'data' in response && 
          typeof (response as any).data === 'object' && 'data' in (response as any).data) {
        return (response as any).data;
      }
      
      // If response is an array (shouldn't happen, but handle it)
      if (Array.isArray(response)) {
        console.warn("Location response is an array, expected object with data property. Wrapping it.");
        return {
          data: response,
          total: response.length,
          page: queryParams.page || 1,
          limit: queryParams.limit || 20,
          totalPages: Math.ceil(response.length / (queryParams.limit || 20)),
        };
      }
      
      // Fallback: return empty structure
      console.error("Unexpected location response structure:", response);
      return {
        data: [],
        total: 0,
        page: queryParams.page || 1,
        limit: queryParams.limit || 20,
        totalPages: 0,
      };
    },
    enabled: autoFetch,
    staleTime: 30 * 1000, // 30 seconds
    placeholderData: (previousData) => previousData, // Keep previous data while refetching
  });

  // Response structure: { data: Location[], total, page, limit, totalPages }
  // Handle case where locationsData might be an array (from query cache with old format)
  let locations: Location[] = [];
  let total = 0;
  let totalPages = 0;
  
  if (Array.isArray(locationsData)) {
    // If data is an array directly (from old query cache format), extract locations
    console.warn("Query cache has array format, converting to object format");
    locations = locationsData;
    total = locationsData.length;
    totalPages = Math.ceil(locationsData.length / limit);
    
    // Invalidate and refetch to get correct format
    queryClient.invalidateQueries({ queryKey: ["locations"], exact: false });
  } else if (locationsData && typeof locationsData === 'object') {
    // Normal case: object with data property
    if ('data' in locationsData && Array.isArray(locationsData.data)) {
      locations = locationsData.data;
      total = locationsData.total ?? 0;
      totalPages = locationsData.totalPages ?? 0;
    } else {
      // Fallback: treat as empty
      console.warn("Unexpected locationsData structure:", locationsData);
      locations = [];
      total = 0;
      totalPages = 0;
    }
  }

  // Create location mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateLocationData) => locationService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["locations"] });
    },
  });

  // Update location mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLocationData }) =>
      locationService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["locations"] });
    },
  });

  // Delete location mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => locationService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["locations"] });
    },
  });

  // Navigation helpers
  const goToPage = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const goToNextPage = useCallback(() => {
    if (page < totalPages) {
      setPage(page + 1);
    }
  }, [page, totalPages]);

  const goToPreviousPage = useCallback(() => {
    if (page > 1) {
      setPage(page - 1);
    }
  }, [page]);

  // Clear filters
  const clearFilters = useCallback(() => {
    setSearch("");
    setType(undefined);
    setIsActive(undefined);
    setIsDefault(undefined);
    setPage(1);
  }, []);

  return {
    // Data
    locations,
    total,
    page,
    limit,
    totalPages,
    isLoading,
    error,

    // Filters
    search,
    setSearch,
    type,
    setType,
    isActive,
    setIsActive,
    isDefault,
    setIsDefault,

    // Sorting
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,

    // Pagination
    goToPage,
    goToNextPage,
    goToPreviousPage,
    setLimit,

    // Actions
    createLocation: createMutation.mutateAsync,
    updateLocation: updateMutation.mutateAsync,
    deleteLocation: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,

    // Utilities
    clearFilters,
    refetch,
  };
}

/**
 * useLocation Hook
 * Hook for fetching a single location by ID
 */
export function useLocation(id: string | undefined) {
  return useQuery({
    queryKey: ["locations", id],
    queryFn: async (): Promise<Location | null> => {
      if (!id) {
        // Return null instead of undefined
        return null;
      }
      try {
        const response = await locationService.getById(id);
        
        // apiClient.get returns response.data which should be ApiResponse<Location>
        // But NestJS returns LocationResponseDto directly, so response might be Location directly
        // Handle both cases
        let location: Location | null = null;
        
        if (response) {
          // If response has a data property (ApiResponse wrapper), extract it
          if (typeof response === 'object' && 'data' in response && !Array.isArray(response)) {
            const apiResponse = response as { data: Location };
            location = apiResponse.data;
          } else if (typeof response === 'object' && !Array.isArray(response) && 'id' in response) {
            // Response is the location directly
            location = response as unknown as Location;
          }
        }
        
        // Ensure we return a valid object or null, never undefined
        if (!location || typeof location !== 'object' || Array.isArray(location)) {
          console.warn("Location response is not a valid object:", location);
          return null;
        }
        
        // Validate that it has required fields
        if (!location.id || !location.name) {
          console.warn("Location response missing required fields:", location);
          return null;
        }
        
        return location;
      } catch (error) {
        console.error("Error fetching location:", error);
        // Return null instead of throwing to prevent query from being undefined
        return null;
      }
    },
    enabled: !!id,
    // Return null as placeholder data to prevent undefined
    placeholderData: null,
    // Retry on error
    retry: 1,
  });
}

/**
 * useDefaultLocation Hook
 * Hook for fetching the default location
 */
export function useDefaultLocation() {
  return useQuery({
    queryKey: ["locations", "default"],
    queryFn: async () => {
      try {
        const response = await locationService.getDefault();

        if (response && typeof response === "object") {
          if ("data" in response) {
            return response.data ?? null;
          }

          // Some environments return the location object directly
          if ("id" in response) {
            return response as any;
          }
        }

        return null;
      } catch (error) {
        console.error("Failed to fetch default location", error);
        return null;
      }
    },
    placeholderData: null,
  });
}

