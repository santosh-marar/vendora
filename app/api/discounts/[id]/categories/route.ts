import { endpoint } from "@/server/api/http";
import {
  addDiscountCategories,
  discountCategoriesSchema,
  removeDiscountCategories,
} from "@/server/services/discount";

/** Body: `{ categoryIds }` */
export const POST = endpoint({
  access: "user",
  input: discountCategoriesSchema,
  handler: ({ ctx, input }) => addDiscountCategories(ctx, input),
});

/** Body: `{ categoryIds }` */
export const DELETE = endpoint({
  access: "user",
  input: discountCategoriesSchema,
  handler: ({ ctx, input }) => removeDiscountCategories(ctx, input),
});
