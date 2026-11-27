import { endpoint, idParam } from "@/server/api/http";
import { getMyOrder } from "@/server/services/order";

export const GET = endpoint({
  access: "user",
  input: idParam,
  handler: ({ ctx, input }) => getMyOrder(ctx, input.id),
});
