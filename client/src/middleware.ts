/**
 * Next.js Middleware
 * Route protection and authentication checks
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const publicRoutes = ["/landing", "/auth/login", "/auth/register", "/auth/forgot-password", "/guides"];

const protectedRoutes = [
  "/",
  "/users",
  "/inventory",
  "/products",
  "/suppliers",
  "/orders",
  "/analytics",
  "/settings",
];

const adminRoutes = ["/settings/users", "/settings/system"];
const managerRoutes = ["/orders/approve", "/analytics/advanced"];

const AUTH_ONLY_MODE = process.env.NEXT_PUBLIC_AUTH_ONLY_MODE === "true";
const authOnlyAllowedPrefixes = ["/auth", "/landing", "/maintenance"];

export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const { pathname } = url;

  // Normalize domain: redirect www to apex to avoid cookie / auth inconsistencies
  if (url.hostname === "www.bkgstock.com") {
    url.hostname = "bkgstock.com";
    return NextResponse.redirect(url);
  }

  if (AUTH_ONLY_MODE) {
    const isAllowed = authOnlyAllowedPrefixes.some((prefix) => pathname.startsWith(prefix));
    if (!isAllowed) {
      return NextResponse.redirect(new URL("/maintenance", request.url));
    }
  }

  // Check if route is public
  const isPublicRoute = publicRoutes.some((route) =>
    pathname.startsWith(route)
  );

  // Check if route is protected
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );

  // Always allow public routes (especially /auth/login)
  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Get auth tokens from httpOnly cookies or header
  // Note: tokens are httpOnly, so we can only check presence (not value)
  const hasAccessToken = request.cookies.has("accessToken");
  const hasRefreshToken = request.cookies.has("refreshToken");
  const token = request.headers.get("authorization")?.replace("Bearer ", "");

  // If accessing protected route without ANY token/cookie, redirect to landing/login
  // Allow access when a refreshToken exists so the client can silently refresh
  if (isProtectedRoute && !hasAccessToken && !hasRefreshToken && !token) {
    // For root path, redirect to landing page
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/landing", request.url));
    }
    // For other protected routes, redirect to login with redirect param
    const loginUrl = new URL("/auth/login", request.url);
    if (!pathname.startsWith("/auth/login")) {
      loginUrl.searchParams.set("redirect", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // If accessing public route with token/cookie, redirect to dashboard
  // But only if we're not in the middle of a login flow (check referer)
  const referer = request.headers.get("referer");
  const isFromLogin = referer?.includes("/auth/login");
  
  if (isPublicRoute && (hasAccessToken || token)) {
    if (pathname === "/auth/login" || pathname === "/landing") {
      // Only redirect if we have a cookie and we're not coming from login
      // This prevents redirect loops during login
      if (!isFromLogin) {
        return NextResponse.redirect(new URL("/", request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};

