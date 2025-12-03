"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";
import ReactQueryDevtoolsWrapper from "@/components/devtools/ReactQueryDevtoolsWrapper";

/**
 * Production-ready QueryClient configuration
 * Optimized for performance, user experience, and reliability
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Stale time: How long data is considered fresh
            staleTime: 5 * 60 * 1000, // 5 minutes - data stays fresh for 5 min
            // Cache time: How long unused data stays in cache
            gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
            // Refetch behavior
            refetchOnWindowFocus: true, // Refetch when user returns to tab
            refetchOnReconnect: true, // Refetch when network reconnects
            refetchOnMount: true, // Refetch when component mounts
            // Retry configuration
            retry: (failureCount, error: any) => {
              // Don't retry on 4xx errors (client errors)
              if (error?.response?.status >= 400 && error?.response?.status < 500) {
                return false;
              }
              // Retry up to 2 times for network/server errors
              return failureCount < 2;
            },
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
            // Network mode
            networkMode: "online", // Only run queries when online
          },
          mutations: {
            // Don't retry mutations by default
            retry: false,
            // Network mode
            networkMode: "online",
            // Error handling
            onError: (error) => {
              // Global error handler for mutations
              console.error("Mutation error:", error);
            },
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtoolsWrapper />
    </QueryClientProvider>
  );
}

