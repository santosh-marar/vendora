import { endpoint } from "@/server/api/http";
import { markAllMyNotificationsRead } from "@/server/services/notification";

export const POST = endpoint({
  access: "user",
  handler: ({ ctx }) => markAllMyNotificationsRead(ctx),
});
