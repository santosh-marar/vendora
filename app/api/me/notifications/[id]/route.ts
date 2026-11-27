import { endpoint, idParam } from "@/server/api/http";
import {
  deleteMyNotification,
  updateMyNotification,
  updateNotificationSchema,
} from "@/server/services/notification";

/** Body: `{ read: boolean }` */
export const PATCH = endpoint({
  access: "user",
  input: updateNotificationSchema,
  handler: ({ ctx, input }) => updateMyNotification(ctx, input),
});

export const DELETE = endpoint({
  access: "user",
  input: idParam,
  handler: ({ ctx, input }) => deleteMyNotification(ctx, input.id),
});
