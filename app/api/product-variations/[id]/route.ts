import { endpoint } from "@/server/api/http";
import { deleteProductVariation, updateProductVariation } from "@/server/services/product";
import { deleteProductVariationSchema, updateProductVariationSchema } from "@/validation/product/variation";

export const PATCH = endpoint({
  access: "seller",
  input: updateProductVariationSchema,
  handler: ({ ctx, input }) => updateProductVariation(ctx, input),
});

export const DELETE = endpoint({
  access: "seller",
  input: deleteProductVariationSchema,
  handler: ({ ctx, input }) => deleteProductVariation(ctx, input.id),
});
