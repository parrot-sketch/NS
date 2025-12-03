/**
 * User Detail Page
 * Page for viewing user details
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import { userService } from "@/services/userService";
import type { User, UserRole } from "@/types/user";
import Button from "@/components/ui/Button";

export default function UserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadUser();
  }, [userId]);

  const loadUser = async () => {
    setLoading(true);
    setError(null);
    try {
      const userData = await userService.getUserById(userId);
      setUser(userData);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load user");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: "activate" | "deactivate" | "delete") => {
    if (!user) return;

    try {
      if (action === "delete") {
        if (!confirm("Are you sure you want to delete this user?")) return;
        await userService.deleteUser(user.id);
        router.push("/users");
      } else if (action === "activate") {
        await userService.activateUser(user.id);
        loadUser();
      } else if (action === "deactivate") {
        if (!confirm("Are you sure you want to deactivate this user?")) return;
        await userService.deactivateUser(user.id);
        loadUser();
      }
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

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center p-8">
          <div className="text-muted-foreground">Loading user...</div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="container mx-auto p-6">
        <div className="rounded-lg border border-error-500/30 bg-error-500/10 p-4 text-error-600">
          {error || "User not found"}
        </div>
        <Button variant="secondary" onClick={() => router.push("/users")} className="mt-4">
          Back to Users
        </Button>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6">
      <div className="mb-6">
        <Button variant="secondary" size="sm" onClick={() => router.back()}>
          ← Back
        </Button>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              {user.firstName} {user.lastName}
            </h1>
            <p className="text-muted-foreground">{user.email}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => router.push(`/users/${user.id}/edit`)}>
              Edit
            </Button>
            {user.isActive ? (
              <Button variant="warning" onClick={() => handleAction("deactivate")}>
                Deactivate
              </Button>
            ) : (
              <Button variant="success" onClick={() => handleAction("activate")}>
                Activate
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* User Information Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <h2 className="mb-4 text-xl font-semibold text-foreground">User Information</h2>
          <dl className="space-y-4">
            <div>
              <dt className="text-sm font-medium text-muted-foreground">Full Name</dt>
              <dd className="mt-1 text-sm text-foreground">
                {user.firstName} {user.lastName}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">Email</dt>
              <dd className="mt-1 text-sm text-foreground">{user.email}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">Role</dt>
              <dd className="mt-1">
                <span
                  className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getRoleBadgeColor(
                    user.role
                  )}`}
                >
                  {user.role}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">Department</dt>
              <dd className="mt-1 text-sm text-foreground">{user.department || "N/A"}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">Status</dt>
              <dd className="mt-1">
                <span
                  className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                    user.isActive
                      ? "bg-success-600 text-white"
                      : "bg-gray-500 text-white"
                  }`}
                >
                  {user.isActive ? "Active" : "Inactive"}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">MFA Enabled</dt>
              <dd className="mt-1 text-sm text-foreground">
                {user.mfaEnabled ? "Yes" : "No"}
              </dd>
            </div>
          </dl>
        </div>

        {/* Activity Information Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <h2 className="mb-4 text-xl font-semibold text-foreground">Activity</h2>
          <dl className="space-y-4">
            <div>
              <dt className="text-sm font-medium text-muted-foreground">Last Login</dt>
              <dd className="mt-1 text-sm text-foreground">
                {user.lastLogin
                  ? new Date(user.lastLogin).toLocaleString()
                  : "Never"}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">Created At</dt>
              <dd className="mt-1 text-sm text-foreground">
                {new Date(user.createdAt).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">Last Updated</dt>
              <dd className="mt-1 text-sm text-foreground">
                {new Date(user.updatedAt).toLocaleString()}
              </dd>
            </div>
          </dl>
        </div>
      </div>
      </div>
    </DashboardLayout>
  );
}

