import { endpoint } from "@/server/api/http";
import { createOrder, createOrderSchema, listOrders, listOrdersQuery } from "@/server/services/order";

export const GET = endpoint({
  access: "admin",
  input: listOrdersQuery,
  handler: ({ ctx, input }) => listOrders(ctx, input),
});

/** Place an order from the current user's cart. */
export const POST = endpoint({
  access: "user",
  input: createOrderSchema,
  status: 201,
  handler: ({ ctx, input }) => createOrder(ctx, input),
});
