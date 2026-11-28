import { endpoint, idParam } from "@/server/api/http";
import { removeCartItem, updateCartItem, updateCartItemSchema } from "@/server/services/cart";

export const PATCH = endpoint({
  access: "user",
  input: updateCartItemSchema,
  handler: ({ ctx, input }) => updateCartItem(ctx, input),
});

export const DELETE = endpoint({
  access: "user",
  input: idParam,
  handler: ({ ctx, input }) => removeCartItem(ctx, input.id),
});
