/**
 * User List Component
 * Displays a table of users with search, filtering, and pagination
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { userService } from "@/services/userService";
import type { User, UserQueryParams, UserListResponse, UserRole } from "@/types/user";
import Button from "@/components/ui/Button";

interface UserListProps {
  onUserSelect?: (user: User) => void;
}

export default function UserList({ onUserSelect }: UserListProps) {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [filters, setFilters] = useState<UserQueryParams>({
    search: "",
    role: undefined,
    department: "",
    isActive: undefined,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  useEffect(() => {
    loadUsers();
  }, [pagination.page, filters]);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response: UserListResponse = await userService.getUsers({
        ...filters,
        page: pagination.page,
        limit: pagination.limit,
      });
      setUsers(response.users);
      setPagination({
        ...pagination,
        total: response.total,
        totalPages: response.totalPages,
      });
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setFilters({ ...filters, search: value });
    setPagination({ ...pagination, page: 1 });
  };

  const handleFilterChange = (key: keyof UserQueryParams, value: any) => {
    setFilters({ ...filters, [key]: value });
    setPagination({ ...pagination, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    setPagination({ ...pagination, page: newPage });
  };

  const handleUserAction = async (userId: string, action: "activate" | "deactivate" | "delete") => {
    try {
      if (action === "delete") {
        if (!confirm("Are you sure you want to delete this user?")) return;
        await userService.deleteUser(userId);
      } else if (action === "activate") {
        await userService.activateUser(userId);
      } else if (action === "deactivate") {
        if (!confirm("Are you sure you want to deactivate this user?")) return;
        await userService.deactivateUser(userId);
      }
      loadUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || `Failed to ${action} user`);
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case "ADMIN":
        return "bg-error-600 text-white";
      case "MANAGER":
        return "bg-warning-600 text-white";
      case "STAFF":
        return "bg-info-600 text-white";
      case "VIEWER":
        return "bg-secondary text-secondary-foreground";
      default:
        return "bg-gray-500 text-white";
    }
  };

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 gap-2">
          <input
            type="text"
            placeholder="Search users..."
            value={filters.search || ""}
            onChange={(e) => handleSearch(e.target.value)}
            className="flex-1 rounded-lg border border-input bg-background px-4 py-2 text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
          <select
            value={filters.role || ""}
            onChange={(e) => handleFilterChange("role", e.target.value || undefined)}
            className="rounded-lg border border-input bg-background px-4 py-2 text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="STAFF">Staff</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <select
            value={filters.isActive === undefined ? "" : filters.isActive.toString()}
            onChange={(e) =>
              handleFilterChange("isActive", e.target.value === "" ? undefined : e.target.value === "true")
            }
            className="rounded-lg border border-input bg-background px-4 py-2 text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        <Button
          variant="primary"
          onClick={() => router.push("/users/new")}
        >
          + New User
        </Button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-error-500/30 bg-error-500/10 p-4 text-error-600">
          {error}
        </div>
      )}

      {/* Users Table */}
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Name</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Email</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Role</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Department</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Status</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Last Login</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No users found
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr
                  key={user.id}
                  className="hover:bg-muted/50 cursor-pointer"
                  onClick={() => {
                    if (onUserSelect) {
                      onUserSelect(user);
                    } else {
                      router.push(`/users/${user.id}`);
                    }
                  }}
                >
                  <td className="px-4 py-3 text-sm text-foreground">
                    {user.firstName} {user.lastName}
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground">{user.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getRoleBadgeColor(
                        user.role
                      )}`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {user.department || "-"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                        user.isActive
                          ? "bg-success-600 text-white"
                          : "bg-gray-500 text-white"
                      }`}
                    >
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {user.lastLogin
                      ? new Date(user.lastLogin).toLocaleDateString()
                      : "Never"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => router.push(`/users/${user.id}/edit`)}
                      >
                        Edit
                      </Button>
                      {user.isActive ? (
                        <Button
                          variant="warning"
                          size="sm"
                          onClick={() => handleUserAction(user.id, "deactivate")}
                        >
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => handleUserAction(user.id, "activate")}
                        >
                          Activate
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}{" "}
            users
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page === 1}
              onClick={() => handlePageChange(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page === pagination.totalPages}
              onClick={() => handlePageChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}













