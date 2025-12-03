"use client";

import { useMemo } from "react";
import { Bell, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useNotifications } from "../hooks/useNotifications";
import { notificationService, type Notification } from "@/services/notificationService";
import { cn } from "@/lib/utils";

interface NotificationsDropdownProps {
  className?: string;
}

export default function NotificationsDropdown({ className }: NotificationsDropdownProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { notifications, isLoading } = useNotifications({
    status: "UNREAD",
    page: 1,
    limit: 10,
  });

  const unreadCount = notifications?.total ?? 0;

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      return await notificationService.markAsRead(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      await notificationService.markAllAsRead();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const items: Notification[] = useMemo(
    () => notifications?.items ?? [],
    [notifications]
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "relative flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors",
            className
          )}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Bell className="h-4 w-4" />
          )}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <button
              type="button"
              className="text-[11px] text-primary hover:underline disabled:opacity-50"
              disabled={markAllAsReadMutation.isPending}
              onClick={() => markAllAsReadMutation.mutate()}
            >
              Mark all as read
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {items.length === 0 ? (
          <div className="px-3 py-6 text-xs text-muted-foreground">
            You&apos;re all caught up. Recent alerts will appear here.
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {items.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className="flex flex-col items-start gap-0.5 py-2 px-2 text-xs cursor-pointer"
                onClick={async () => {
                  if (notification.status === "UNREAD") {
                    await markAsReadMutation.mutateAsync(notification.id);
                  }

                  if (notification.resource && notification.resourceId) {
                    if (notification.resource === "InventoryAdjustment") {
                      router.push(
                        `/inventory/adjustments/${notification.resourceId}`
                      );
                    } else if (notification.resource === "Expense") {
                      router.push(`/purchases/expenses/${notification.resourceId}`);
                    } else if (notification.resource === "Product") {
                      // Low stock or product-related notifications:
                      // take the user directly to the item's Inventory tab
                      router.push(
                        `/items/${notification.resourceId}?tab=inventory`
                      );
                    }
                  }
                }}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <p className="font-medium text-foreground truncate">
                    {notification.title}
                  </p>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(notification.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-2">
                  {notification.body}
                </p>
              </DropdownMenuItem>
            ))}
          </div>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-xs text-primary cursor-pointer"
          onClick={() => router.push("/notifications")}
        >
          View all notifications
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}



