/**
 * New User Page
 * Page for creating a new user
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import { userService } from "@/services/userService";
import type { CreateUserData, UpdateUserData } from "@/types/user";
import UserForm from "@/features/users/components/UserForm";
import Button from "@/components/ui/Button";

export default function NewUserPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: CreateUserData | UpdateUserData) => {
    setLoading(true);
    setError(null);

    try {
      await userService.createUser(data as CreateUserData);
      router.push("/users");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to create user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6">
      <div className="mb-6">
        <Button variant="secondary" size="sm" onClick={() => router.back()}>
          ← Back
        </Button>
        <h1 className="mt-4 text-3xl font-semibold text-foreground mb-2">Create New User</h1>
        <p className="text-muted-foreground">Add a new user to the system</p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-error-500/30 bg-error-500/10 p-4 text-error-600">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card p-8 shadow-soft">
        <UserForm
          onSubmit={handleSubmit}
          onCancel={() => router.back()}
          loading={loading}
        />
      </div>
      </div>
    </DashboardLayout>
  );
}

