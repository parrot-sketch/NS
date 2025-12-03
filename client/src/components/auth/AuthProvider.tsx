/**
 * Auth Provider Component
 * Initializes authentication state on app load
 */

"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks";

interface AuthProviderProps {
  children: React.ReactNode;
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const { initialize } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Only run on client side
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    // Initialize auth state on mount (only once, and only on client)
    if (isMounted && !isInitialized) {
      initialize()
        .then(() => {
          setIsInitialized(true);
        })
        .catch(() => {
          // Silently fail initialization - user can still access login page
          setIsInitialized(true);
        });
    }
  }, [initialize, isInitialized, isMounted]);

  // Don't block rendering while loading - let pages handle their own auth checks
  return <>{children}</>;
}

