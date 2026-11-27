import { endpoint } from "@/server/api/http";
import { moveToCartSchema, moveWishlistItemToCart } from "@/server/services/cart";

export const POST = endpoint({
  access: "user",
  input: moveToCartSchema,
  handler: ({ ctx, input }) => moveWishlistItemToCart(ctx, input),
});
