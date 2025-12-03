/**
 * Edit User Page
 * Page for editing an existing user
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import { userService } from "@/services/userService";
import type { User, UpdateUserData } from "@/types/user";
import UserForm from "@/features/users/components/UserForm";

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const handleSubmit = async (data: UpdateUserData) => {
    setSaving(true);
    setError(null);

    try {
      await userService.updateUser(userId, data);
      router.push(`/users/${userId}`);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update user");
    } finally {
      setSaving(false);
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
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-foreground mb-2">Edit User</h1>
        <p className="text-muted-foreground">Update user information</p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-error-500/30 bg-error-500/10 p-4 text-error-600">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card p-8 shadow-soft">
        <UserForm
          user={user}
          onSubmit={handleSubmit}
          onCancel={() => router.back()}
          loading={saving}
        />
      </div>
      </div>
    </DashboardLayout>
  );
}

