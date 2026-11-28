import { endpoint } from "@/server/api/http";
import { toggleDiscount, toggleDiscountSchema } from "@/server/services/discount";

/** Flip a discount between active and inactive. Body: `{ shopId }` */
export const POST = endpoint({
  access: "user",
  input: toggleDiscountSchema,
  handler: ({ ctx, input }) => toggleDiscount(ctx, input),
});
