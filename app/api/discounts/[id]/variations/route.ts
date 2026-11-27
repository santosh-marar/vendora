import { endpoint } from "@/server/api/http";
import {
  addVariationDiscounts,
  addVariationDiscountsSchema,
  removeVariationDiscounts,
  removeVariationDiscountsSchema,
} from "@/server/services/discount";

/** Attach product variations to a PRODUCT-scope discount. Body: `{ variationIds }` */
export const POST = endpoint({
  access: "user",
  input: addVariationDiscountsSchema,
  handler: ({ ctx, input }) => addVariationDiscounts(ctx, input),
});

/** Detach product variations. Body: `{ variationIds }` */
export const DELETE = endpoint({
  access: "user",
  input: removeVariationDiscountsSchema,
  handler: ({ ctx, input }) => removeVariationDiscounts(ctx, input),
});
