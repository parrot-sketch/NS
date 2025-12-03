"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { Bell, Loader2 } from "lucide-react";
import GuardedPage from "@/components/auth/GuardedPage";
import { useNotifications } from "@/features/notifications/hooks/useNotifications";
import {
  notificationService,
  type Notification,
  type NotificationStatus,
  type NotificationSeverity,
} from "@/services/notificationService";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import ModuleHeader from "@/components/layout/ModuleHeader";
import type { FilterConfig, BreadcrumbItem } from "@/components/layout/types";

const STATUS_OPTIONS: Array<{ value: NotificationStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "UNREAD", label: "Unread" },
  { value: "READ", label: "Read" },
  { value: "ARCHIVED", label: "Archived" },
];

const SEVERITY_OPTIONS: Array<{ value: NotificationSeverity | "ALL"; label: string }> = [
  { value: "ALL", label: "All severities" },
  { value: "INFO", label: "Info" },
  { value: "WARNING", label: "Warning" },
  { value: "CRITICAL", label: "Critical" },
];

export default function NotificationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [status, setStatus] = useState<NotificationStatus | "ALL">("UNREAD");
  const [severity, setSeverity] = useState<NotificationSeverity | "ALL">("ALL");
  const [search, setSearch] = useState("");

  const { notifications, isLoading, error, refetch } = useNotifications({
    page,
    limit,
    status: status === "ALL" ? undefined : (status as NotificationStatus),
    severity: severity === "ALL" ? undefined : (severity as NotificationSeverity),
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const statusFilter: FilterConfig<NotificationStatus | "ALL"> = {
    label: "Status",
    key: "status",
    value: status,
    defaultValue: "ALL",
    options: STATUS_OPTIONS,
    onChange: (value) => {
      setStatus(value);
      setPage(1);
    },
    onClear: () => setStatus("ALL"),
  };

  const severityFilter: FilterConfig<NotificationSeverity | "ALL"> = {
    label: "Severity",
    key: "severity",
    value: severity,
    defaultValue: "ALL",
    options: SEVERITY_OPTIONS,
    onChange: (value) => {
      setSeverity(value as NotificationSeverity | "ALL");
      setPage(1);
    },
    onClear: () => setSeverity("ALL"),
  };

  const handleOpenNotification = async (notification: Notification) => {
    if (notification.status === "UNREAD") {
      await markAsReadMutation.mutateAsync(notification.id);
    }

    if (notification.resource && notification.resourceId) {
      if (notification.resource === "InventoryAdjustment") {
        router.push(`/inventory/adjustments/${notification.resourceId}`);
      } else if (notification.resource === "Expense") {
        router.push(`/purchases/expenses/${notification.resourceId}`);
      }
    }
  };

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Dashboard", href: "/" },
    { label: "Notifications" },
  ];

  return (
    <GuardedPage>
      <>
        <ModuleHeader
          title="Notifications"
          subtitle="Stay on top of inventory, purchase, and compliance events."
          breadcrumbs={breadcrumbs}
          search={{
            value: search,
            onChange: (value) => {
              setSearch(value);
              setPage(1);
            },
            placeholder: "Search notifications...",
          }}
          filters={[statusFilter, severityFilter]}
        />

        <div className="px-4 py-4 sm:p-6">
          <div className="mx-auto max-w-5xl">
            <div className="bg-card rounded-lg border border-border">
              {isLoading && !notifications ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-sm text-muted-foreground">
                    Loading notifications...
                  </span>
                </div>
              ) : error ? (
                <div className="p-6 text-sm text-destructive">
                  Error loading notifications: {error.message}
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-3"
                    onClick={() => refetch()}
                  >
                    Retry
                  </Button>
                </div>
              ) : notifications && notifications.items.length > 0 ? (
                <>
                  <ul className="divide-y divide-border">
                    {notifications.items
                      .filter((n) =>
                        search
                          ? (n.title + " " + n.body)
                              .toLowerCase()
                              .includes(search.toLowerCase())
                          : true
                      )
                      .map((notification) => (
                        <li
                          key={notification.id}
                          className={cn(
                            "flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-muted/50",
                            notification.status === "UNREAD" && "bg-muted/40"
                          )}
                          onClick={() => handleOpenNotification(notification)}
                        >
                          <div className="mt-1">
                            <Bell
                              className={cn(
                                "h-4 w-4",
                                notification.severity === "CRITICAL"
                                  ? "text-red-600"
                                  : notification.severity === "WARNING"
                                  ? "text-yellow-600"
                                  : "text-muted-foreground"
                              )}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center">
                              <p className="text-sm font-medium text-foreground truncate">
                                {notification.title}
                              </p>
                              <span className="text-xs text-muted-foreground">
                                {new Date(notification.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                              {notification.body}
                            </p>
                          </div>
                          {notification.status === "UNREAD" && (
                            <span className="ml-2 mt-1 inline-flex h-2 w-2 rounded-full bg-blue-500" />
                          )}
                        </li>
                      ))}
                  </ul>

                  <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
                    <div>
                      Showing{" "}
                      {notifications.items.length > 0
                        ? `${(page - 1) * limit + 1}-${
                            (page - 1) * limit + notifications.items.length
                          }`
                        : 0}{" "}
                      of {notifications.total}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <span>
                        Page {page} of {notifications.totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= (notifications.totalPages || 1)}
                        onClick={() =>
                          setPage((p) =>
                            p < (notifications.totalPages || 1) ? p + 1 : p
                          )
                        }
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-6 text-sm text-muted-foreground">
                  No notifications yet. Once you start creating adjustments, expenses, and other
                  transactions, alerts will appear here.
                </div>
              )}
            </div>
          </div>
        </div>
      </>
    </GuardedPage>
  );
}


