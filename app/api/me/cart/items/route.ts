import { endpoint } from "@/server/api/http";
import { addCartItem, addCartItemSchema, clearCart } from "@/server/services/cart";

export const POST = endpoint({
  access: "user",
  input: addCartItemSchema,
  status: 201,
  handler: ({ ctx, input }) => addCartItem(ctx, input),
});

/** Remove every item from the cart. */
export const DELETE = endpoint({
  access: "user",
  handler: ({ ctx }) => clearCart(ctx),
});
