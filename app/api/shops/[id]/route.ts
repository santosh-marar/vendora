import { endpoint } from "@/server/api/http";
import { deleteShop, updateShop } from "@/server/services/shop";
import { shopDeleteSchema, shopUpdateSchema } from "@/validation/shop";

export const PATCH = endpoint({
  access: "seller",
  input: shopUpdateSchema,
  handler: ({ ctx, input }) => updateShop(ctx, input),
});

export const DELETE = endpoint({
  access: "seller",
  input: shopDeleteSchema,
  handler: ({ ctx, input }) => deleteShop(ctx, input.id),
});
