import { endpoint } from "@/server/api/http";
import { applyDiscountToCart, cartDiscountSchema } from "@/server/services/discount";

/** Apply a CART-scope discount. Body: `{ discountId }` */
export const POST = endpoint({
  access: "user",
  input: cartDiscountSchema,
  status: 201,
  handler: ({ ctx, input }) => applyDiscountToCart(ctx, input),
});
