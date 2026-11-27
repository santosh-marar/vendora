import { endpoint } from "@/server/api/http";
import { createDiscount, createDiscountSchema, listDiscounts, listDiscountsQuery } from "@/server/services/discount";

/** Admin listing of every discount. */
export const GET = endpoint({
  access: "admin",
  input: listDiscountsQuery,
  handler: ({ ctx, input }) => listDiscounts(ctx, input),
});

export const POST = endpoint({
  access: "user",
  input: createDiscountSchema,
  status: 201,
  handler: ({ ctx, input }) => createDiscount(ctx, input),
});
