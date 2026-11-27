"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { listMyNotifications } from "@/server/services/notification";

import { useApiMutation, type Data, type QueryOptions } from "./utils";

export const notificationKeys = { all: ["notifications"] as const };

type NotificationList = Data<typeof listMyNotifications>;
export type Notification = NotificationList["items"][number];

/** `GET /api/me/notifications` — polls so new notifications show up on their own. */
export function useNotifications(
  { limit = 20 }: { limit?: number } = {},
  options?: QueryOptions<NotificationList>
) {
  return useQuery({
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    ...options,
    queryKey: [...notificationKeys.all, { limit }],
    queryFn: ({ signal }) =>
      api.get<NotificationList>(`/me/notifications`, { limit }, signal),
  });
}

export function useMarkNotificationRead() {
  return useApiMutation(
    ({ id, read = true }: { id: string; read?: boolean }) =>
      api.patch(`/me/notifications/${id}`, { read }),
    [notificationKeys.all]
  );
}

export function useMarkAllNotificationsRead() {
  return useApiMutation(
    (_: void) => api.post(`/me/notifications/read-all`),
    [notificationKeys.all]
  );
}

export function useDeleteNotification() {
  return useApiMutation(
    ({ id }: { id: string }) => api.delete(`/me/notifications/${id}`),
    [notificationKeys.all]
  );
}
