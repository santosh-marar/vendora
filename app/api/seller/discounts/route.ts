import { endpoint } from "@/server/api/http";
import { listSellerDiscounts, listSellerDiscountsQuery } from "@/server/services/discount";

export const GET = endpoint({
  access: "user",
  input: listSellerDiscountsQuery,
  handler: ({ ctx, input }) => listSellerDiscounts(ctx, input),
});
