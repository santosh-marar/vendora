import { endpoint } from "@/server/api/http";
import { cartDiscountSchema, removeDiscountFromCart } from "@/server/services/discount";

export const DELETE = endpoint({
  access: "user",
  input: cartDiscountSchema,
  handler: ({ ctx, input }) => removeDiscountFromCart(ctx, input),
});
