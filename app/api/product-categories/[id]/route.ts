import { endpoint } from "@/server/api/http";
import { deleteProductCategory, updateProductCategory } from "@/server/services/product";
import { deleteProductCategorySchema, updateProductCategorySchema } from "@/validation/product/category";

export const PATCH = endpoint({
  access: "admin",
  input: updateProductCategorySchema,
  handler: ({ ctx, input }) => updateProductCategory(ctx, input),
});

export const DELETE = endpoint({
  access: "admin",
  input: deleteProductCategorySchema,
  handler: ({ ctx, input }) => deleteProductCategory(ctx, input.id),
});
