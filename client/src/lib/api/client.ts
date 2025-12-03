/**
 * API Client
 * Centralized API client configuration and utilities
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from "axios";
import { config } from "@/config";

class ApiClient {
  private client: AxiosInstance;
  private isRefreshing = false;
  private failedQueue: Array<{
    resolve: (value?: unknown) => void;
    reject: (error?: unknown) => void;
  }> = [];

  constructor() {
    this.client = axios.create({
      baseURL: config.api.baseUrl,
      timeout: config.api.timeout,
      headers: {
        "Content-Type": "application/json",
      },
      withCredentials: true, // Enable sending cookies (httpOnly cookies)
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        // Skip auth for public endpoints
        if (config.url?.includes('/auth/login') || 
            config.url?.includes('/auth/register') ||
            config.url?.includes('/auth/refresh')) {
          return config;
        }
        
        // With httpOnly cookies, tokens are sent automatically
        // But we can still support Authorization header for API clients
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        // Note: No warning if no token - cookies will be used automatically
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor with token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        // Skip token refresh for logout endpoint
        if (originalRequest.url?.includes('/auth/logout')) {
          return Promise.reject(error);
        }

        // Handle server errors (5xx) - don't treat as auth errors
        if (error.response?.status >= 500 && error.response?.status < 600) {
          // 502 Bad Gateway, 503 Service Unavailable, etc. are server issues
          // Don't logout or redirect - these are temporary server problems
          (error as any).isServerError = true;
          return Promise.reject(error);
        }

        // Handle 401 Unauthorized
        if (error.response?.status === 401 && !originalRequest._retry) {
          // Skip token refresh for auth endpoints (login, register, refresh)
          if (originalRequest.url?.includes('/auth/login') || 
              originalRequest.url?.includes('/auth/register') ||
              originalRequest.url?.includes('/auth/refresh')) {
            return Promise.reject(error);
          }

          if (this.isRefreshing) {
            // If already refreshing, queue this request
            return new Promise((resolve, reject) => {
              this.failedQueue.push({ resolve, reject });
            })
              .then(() => {
                const token = this.getAuthToken();
                if (originalRequest.headers && token) {
                  originalRequest.headers.Authorization = `Bearer ${token}`;
                }
                return this.client(originalRequest);
              })
              .catch((err) => {
                return Promise.reject(err);
              });
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            // Attempt to refresh token
            await this.refreshAccessToken();
            
            // Process queued requests
            this.processQueue(null);
            
            // Retry original request with new token
            const token = this.getAuthToken();
            if (originalRequest.headers && token) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return this.client(originalRequest);
          } catch (refreshError: any) {
            // If refresh failed because no token exists (isAuthError), 
            // don't redirect - just reject the original error
            // This is normal for unauthenticated users
            if (refreshError.isAuthError) {
              // No valid session - this is normal for unauthenticated users
              // Process queue with error
              this.processQueue(refreshError);
              this.isRefreshing = false;
              return Promise.reject(error); // Return original 401 error, not refresh error
            }
            
            // Refresh failed for other reasons - user needs to login again
            this.processQueue(refreshError);
            this.handleUnauthorized();
            this.isRefreshing = false;
            return Promise.reject(refreshError);
          } finally {
            this.isRefreshing = false;
          }
        }

        // Handle network errors
        if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
          this.handleNetworkError(error);
        }

        // Handle other errors
        if (error.response?.status === 403) {
          // Forbidden - user doesn't have permission
          console.error("Access forbidden");
        }

        return Promise.reject(error);
      }
    );
  }

  private async refreshAccessToken(): Promise<void> {
    try {
      // Check if we have a refresh token cookie before attempting refresh
      // In browser, we can't read httpOnly cookies, but we can try the refresh
      // If it fails with 401, it means no valid refresh token exists
      
      // Call refresh endpoint - cookies are sent automatically with withCredentials
      // Backend reads refreshToken from cookie
      const response = await axios.post<{ message: string }>(
        `${config.api.baseUrl}/auth/refresh`,
        {}, // Empty body - refresh token comes from cookie
        {
          // Don't use apiClient here to avoid infinite loop
          headers: {
            "Content-Type": "application/json",
          },
          withCredentials: true, // Send cookies
        }
      );

      // Token is now in httpOnly cookie, no need to store it
      // The cookie is automatically sent with subsequent requests
    } catch (error: any) {
      // If it's a network error, don't immediately logout - might be temporary
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        console.error("Network error during token refresh:", error);
        throw new Error("Network error - please check your connection");
      }
      
      // If it's a server error (5xx), don't logout - server is down
      if (error.response?.status >= 500 && error.response?.status < 600) {
        const serverError = new Error("Server error during token refresh");
        (serverError as any).isServerError = true;
        throw serverError;
      }
      
      // If it's an auth error (401, 403), it means no valid refresh token
      // This is normal if user hasn't logged in yet - don't logout or throw
      if (error.response?.status === 401 || error.response?.status === 403) {
        // Silently fail - this is expected if user is not authenticated
        // Don't call handleUnauthorized() as it will redirect to login
        // Just throw a specific error that can be caught by the caller
        const authError = new Error("No valid refresh token");
        (authError as any).isAuthError = true;
        throw authError;
      }
      
      // Other errors
      console.error("Token refresh failed:", error);
      throw error;
    }
  }

  private processQueue(error: unknown) {
    this.failedQueue.forEach((promise) => {
      if (error) {
        promise.reject(error);
      } else {
        promise.resolve();
      }
    });
    this.failedQueue = [];
  }

  private getAuthToken(): string | null {
    // With httpOnly cookies, tokens are sent automatically
    // This method is kept for backward compatibility with API clients that use Authorization header
    // For browser clients, cookies are used automatically via withCredentials
    if (typeof window !== "undefined") {
      // Check sessionStorage as fallback (for API clients or migration period)
      const sessionToken = sessionStorage.getItem("accessToken");
      if (sessionToken) return sessionToken;
    }
    return null;
  }

  private handleUnauthorized() {
    if (typeof window !== "undefined") {
      // Clear any local token storage (fallback)
      sessionStorage.removeItem("accessToken");
      
      // Clear auth store (don't await to avoid blocking)
      import("@/stores/authStore").then(({ useAuthStore }) => {
        useAuthStore.getState().logout().catch(() => {
          // Ignore logout errors
        });
      }).catch(() => {
        // Ignore import errors
      });
      
      // Only redirect if not already on login page
      if (!window.location.pathname.startsWith("/auth/login")) {
        const currentPath = window.location.pathname;
        window.location.href = `/auth/login?redirect=${encodeURIComponent(currentPath)}`;
      }
    }
  }

  private handleNetworkError(error: AxiosError) {
    // For network errors, check if it's likely an auth issue
    // (e.g., CORS error, connection refused, etc.)
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      console.warn("Network issue detected while calling API:", error.message);
      (error as any).isNetworkError = true;
    }
  }

  // HTTP Methods
  async get<T>(url: string, config?: AxiosRequestConfig) {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  async patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    const response = await this.client.patch<T>(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig) {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }
}

export const apiClient = new ApiClient();

