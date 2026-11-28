import { endpoint, idParam } from "@/server/api/http";
import { deleteOrderItem, updateOrderItem, updateOrderItemSchema } from "@/server/services/order";

export const PATCH = endpoint({
  access: "admin",
  input: updateOrderItemSchema,
  handler: ({ ctx, input }) => updateOrderItem(ctx, input),
});

export const DELETE = endpoint({
  access: "admin",
  input: idParam,
  handler: ({ ctx, input }) => deleteOrderItem(ctx, input.id),
});
