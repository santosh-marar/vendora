import { endpoint } from "@/server/api/http";
import { listSellerOrders, listSellerOrdersQuery } from "@/server/services/order";

/** Order items that belong to the current seller's shop. */
export const GET = endpoint({
  access: "seller",
  input: listSellerOrdersQuery,
  handler: ({ ctx, input }) => listSellerOrders(ctx, input),
});
