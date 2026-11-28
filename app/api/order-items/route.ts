import { endpoint } from "@/server/api/http";
import { createOrderItem, createOrderItemSchema } from "@/server/services/order";

export const POST = endpoint({
  access: "admin",
  input: createOrderItemSchema,
  status: 201,
  handler: ({ ctx, input }) => createOrderItem(ctx, input),
});
