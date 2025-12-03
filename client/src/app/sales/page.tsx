"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Sales Index Page
 * Redirect to the primary Sales view (Sales Orders list).
 * This avoids a 404 when navigation or breadcrumbs point to `/sales`.
 * 
 * Using client-side redirect to avoid Next.js performance measurement issues
 * with server-side redirect() that can cause negative timestamps.
 */
export default function SalesIndexPage() {
  const router = useRouter();
  
  useEffect(() => {
    router.replace("/sales/orders");
  }, [router]);
  
  // Show loading state during redirect
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-muted-foreground">Redirecting...</div>
    </div>
  );
}



