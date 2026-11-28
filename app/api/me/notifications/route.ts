import { endpoint } from "@/server/api/http";
import { listMyNotifications, listNotificationsQuery } from "@/server/services/notification";

/** `?limit=20&unreadOnly=true` → `{ items, unreadCount }` */
export const GET = endpoint({
  access: "user",
  input: listNotificationsQuery,
  handler: ({ ctx, input }) => listMyNotifications(ctx, input),
});
