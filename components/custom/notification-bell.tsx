"use client";

import { formatDistanceToNow } from "date-fns";
import {
  Bell,
  CheckCheck,
  CreditCard,
  Package,
  ShieldCheck,
  ShoppingBag,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  type Notification,
} from "@/hooks/api/notifications";
import { cn } from "@/lib/utils";

const ICONS: Record<Notification["type"], LucideIcon> = {
  ORDER_PLACED: ShoppingBag,
  NEW_ORDER: Package,
  ORDER_STATUS: Package,
  PAYMENT_SUCCESS: CreditCard,
  PAYMENT_FAILED: XCircle,
  ROLE_CHANGED: ShieldCheck,
  SYSTEM: Bell,
};

export function NotificationItem({
  notification,
  onOpen,
}: {
  notification: Notification;
  onOpen: (notification: Notification) => void;
}) {
  const Icon = ICONS[notification.type] ?? Bell;
  const failed = notification.type === "PAYMENT_FAILED";

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={cn(
        "flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-muted",
        !notification.read && "bg-primary/5"
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
          failed ? "bg-red-100 text-red-600" : "bg-muted text-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span
            className={cn(
              "text-sm leading-snug",
              !notification.read && "font-semibold"
            )}
          >
            {notification.title}
          </span>
          {!notification.read && (
            <span
              aria-label="Unread"
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
            />
          )}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground line-clamp-2">
          {notification.message}
        </span>
        <span className="mt-1 block text-[11px] text-muted-foreground">
          {formatDistanceToNow(notification.createdAt, { addSuffix: true })}
        </span>
      </span>
    </button>
  );
}

/** Opens a notification: marks it read and follows its link. */
export function useOpenNotification(onDone?: () => void) {
  const router = useRouter();
  const markRead = useMarkNotificationRead();

  return (notification: Notification) => {
    if (!notification.read) markRead.mutate({ id: notification.id });
    onDone?.();
    if (notification.link) router.push(notification.link);
  };
}

/** Bell with unread badge and a dropdown of recent notifications. Hidden when signed out. */
export function NotificationBell({ className }: { className?: string }) {
  const { status } = useSession();
  const [open, setOpen] = useState(false);

  const { data } = useNotifications(
    { limit: 10 },
    { enabled: status === "authenticated" }
  );
  const markAllRead = useMarkAllNotificationsRead();
  const openNotification = useOpenNotification(() => setOpen(false));

  useToastNewNotifications(data?.items);

  if (status !== "authenticated") return null;

  const unread = data?.unreadCount ?? 0;
  const items = data?.items ?? [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("relative rounded-full", className)}
          aria-label={
            unread ? `Notifications, ${unread} unread` : "Notifications"
          }
        >
          <Bell className="h-6 w-6" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(24rem,calc(100vw-2rem))] p-0"
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="font-semibold">Notifications</p>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            disabled={unread === 0 || markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            <CheckCheck className="mr-1 h-4 w-4" />
            Mark all read
          </Button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
            <Bell className="h-8 w-8 opacity-40" />
            You&apos;re all caught up.
          </div>
        ) : (
          <div className="max-h-96 divide-y overflow-y-auto">
            {items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onOpen={openNotification}
              />
            ))}
          </div>
        )}

        <div className="border-t p-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            asChild
            onClick={() => setOpen(false)}
          >
            <Link href="/user/notifications">View all notifications</Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Shows a toast for notifications that arrive while the page is open
 * (not for ones that already existed when it loaded).
 */
function useToastNewNotifications(items: Notification[] | undefined) {
  const seen = useRef<Set<string> | null>(null);
  const openNotification = useOpenNotification();

  useEffect(() => {
    if (!items) return;
    if (seen.current === null) {
      seen.current = new Set(items.map((n) => n.id));
      return;
    }
    for (const n of items) {
      if (seen.current.has(n.id)) continue;
      seen.current.add(n.id);
      if (!n.read) {
        toast(n.title, {
          description: n.message,
          action: n.link
            ? { label: "View", onClick: () => openNotification(n) }
            : undefined,
        });
      }
    }
    // openNotification is recreated each render; only react to new items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);
}
