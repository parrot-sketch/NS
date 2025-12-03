/**
 * User Service
 * API service for user management operations
 */

import { apiClient } from "@/lib/api/client";
import type {
  User,
  CreateUserData,
  UpdateUserData,
  UserQueryParams,
  UserListResponse,
} from "@/types/user";

export const userService = {
  /**
   * Get all users with pagination and filtering
   */
  async getUsers(params?: UserQueryParams): Promise<UserListResponse> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append("page", params.page.toString());
    if (params?.limit) queryParams.append("limit", params.limit.toString());
    if (params?.search) queryParams.append("search", params.search);
    if (params?.role) queryParams.append("role", params.role);
    if (params?.department) queryParams.append("department", params.department);
    if (params?.isActive !== undefined) queryParams.append("isActive", params.isActive.toString());
    if (params?.sortBy) queryParams.append("sortBy", params.sortBy);
    if (params?.sortOrder) queryParams.append("sortOrder", params.sortOrder);

    const queryString = queryParams.toString();
    const url = `/users${queryString ? `?${queryString}` : ""}`;
    
    return apiClient.get<UserListResponse>(url);
  },

  /**
   * Get a single user by ID
   */
  async getUserById(id: string): Promise<User> {
    return apiClient.get<User>(`/users/${id}`);
  },

  /**
   * Create a new user
   */
  async createUser(data: CreateUserData): Promise<User> {
    return apiClient.post<User>("/users", data);
  },

  /**
   * Update a user
   */
  async updateUser(id: string, data: UpdateUserData): Promise<User> {
    return apiClient.put<User>(`/users/${id}`, data);
  },

  /**
   * Delete a user (soft delete)
   */
  async deleteUser(id: string): Promise<void> {
    return apiClient.delete(`/users/${id}`);
  },

  /**
   * Activate a user
   */
  async activateUser(id: string): Promise<User> {
    return apiClient.post<User>(`/users/${id}/activate`);
  },

  /**
   * Deactivate a user
   */
  async deactivateUser(id: string): Promise<User> {
    return apiClient.post<User>(`/users/${id}/deactivate`);
  },
};



















