"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Purchases Index Page
 * For now, redirect to the primary Purchases view (Vendors list).
 * This avoids a 404 when navigation or breadcrumbs point to `/purchases`.
 * 
 * Using client-side redirect to avoid Next.js performance measurement issues
 * with server-side redirect() that can cause negative timestamps.
 */
export default function PurchasesIndexPage() {
  const router = useRouter();
  
  useEffect(() => {
    router.replace("/purchases/vendors");
  }, [router]);
  
  // Show loading state during redirect
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-muted-foreground">Redirecting...</div>
    </div>
  );
}



