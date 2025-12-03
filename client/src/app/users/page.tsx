/**
 * Users Page
 * Main page for user management
 */

"use client";

import { useRouter } from "next/navigation";
import GuardedPage from "@/components/auth/GuardedPage";
import UserList from "@/features/users/components/UserList";

export default function UsersPage() {
  const router = useRouter();

  return (
    <GuardedPage requiredPermissions={["users.view"]}>
      <div className="container mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-semibold text-foreground mb-2">User Management</h1>
          <p className="text-muted-foreground">
            Manage users, roles, and permissions for your medical inventory system
          </p>
        </div>

        <UserList
          onUserSelect={(user) => {
            router.push(`/users/${user.id}`);
          }}
        />
      </div>
    </GuardedPage>
  );
}

