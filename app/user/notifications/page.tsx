"use client";

import { Bell, CheckCheck, Loader2, Trash2 } from "lucide-react";

import SecondaryNavbar from "@/components/custom/secondary-navbar";
import {
  NotificationItem,
  useOpenNotification,
} from "@/components/custom/notification-bell";
import { Button } from "@/components/ui/button";
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useNotifications,
} from "@/hooks/api/notifications";

export default function NotificationsPage() {
  const { data, isLoading } = useNotifications({ limit: 100 });
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotification = useDeleteNotification();
  const openNotification = useOpenNotification();

  const items = data?.items ?? [];
  const unread = data?.unreadCount ?? 0;

  return (
    <>
      <SecondaryNavbar pageName="Notifications" />
      <div className="custom-layout mb-16 max-w-2xl">
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {unread > 0 ? `${unread} unread` : "No unread notifications"}
          </p>
          <Button
            variant="outline"
            size="sm"
            disabled={unread === 0 || markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            <CheckCheck className="mr-1 h-4 w-4" />
            Mark all read
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border py-16 text-center text-muted-foreground">
            <Bell className="h-10 w-10 opacity-40" />
            <p>No notifications yet.</p>
            <p className="text-sm">
              Order and payment updates will show up here.
            </p>
          </div>
        ) : (
          <ul className="divide-y overflow-hidden rounded-lg border">
            {items.map((notification) => (
              <li key={notification.id} className="flex items-stretch">
                <div className="min-w-0 flex-1">
                  <NotificationItem
                    notification={notification}
                    onOpen={openNotification}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-auto shrink-0 rounded-none px-4 text-muted-foreground hover:text-red-600"
                  aria-label="Delete notification"
                  onClick={() =>
                    deleteNotification.mutate({ id: notification.id })
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
