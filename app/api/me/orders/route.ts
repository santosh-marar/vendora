import { endpoint } from "@/server/api/http";
import { listMyOrders } from "@/server/services/order";

export const GET = endpoint({
  access: "user",
  handler: ({ ctx }) => listMyOrders(ctx),
});
