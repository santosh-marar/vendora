import { endpoint, idParam } from "@/server/api/http";
import { deleteDiscount, getDiscount, updateDiscount, updateDiscountSchema } from "@/server/services/discount";

export const GET = endpoint({
  access: "user",
  input: idParam,
  handler: ({ ctx, input }) => getDiscount(ctx, input.id),
});

export const PATCH = endpoint({
  access: "user",
  input: updateDiscountSchema,
  handler: ({ ctx, input }) => updateDiscount(ctx, input),
});

export const DELETE = endpoint({
  access: "user",
  input: idParam,
  handler: ({ ctx, input }) => deleteDiscount(ctx, input.id),
});
