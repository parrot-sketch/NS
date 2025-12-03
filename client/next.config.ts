import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Enable standalone output for Docker
  output: 'standalone',
  
  // Explicitly enable Turbopack to coexist with custom webpack tweaks
  turbopack: {},
  
  // Transpile packages that need to be processed by Next.js
  transpilePackages: ['@zxing/browser', '@zxing/library'],
  
  // Skip static generation for pages that use dynamic features
  // This prevents prerendering errors with useSearchParams, etc.
  
  // Webpack configuration for browser-only libraries
  webpack: (config, { isServer }) => {
    // Don't bundle browser-only libraries on the server
    if (isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    return config;
  },
};

export default nextConfig;
