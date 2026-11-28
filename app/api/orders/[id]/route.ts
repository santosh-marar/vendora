import { endpoint, idParam } from "@/server/api/http";
import { deleteOrder, getOrder, updateOrder, updateOrderSchema } from "@/server/services/order";

export const GET = endpoint({
  access: "admin",
  input: idParam,
  handler: ({ ctx, input }) => getOrder(ctx, input.id),
});

export const PATCH = endpoint({
  access: "admin",
  input: updateOrderSchema,
  handler: ({ ctx, input }) => updateOrder(ctx, input),
});

export const DELETE = endpoint({
  access: "user",
  input: idParam,
  handler: ({ ctx, input }) => deleteOrder(ctx, input.id),
});
