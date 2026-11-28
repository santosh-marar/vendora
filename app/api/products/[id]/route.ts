import { endpoint, idParam } from "@/server/api/http";
import { deleteProduct, getProduct, updateProduct } from "@/server/services/product";
import { deleteProductSchema, updateProductSchema } from "@/validation/product/product";

export const GET = endpoint({
  access: "public",
  input: idParam,
  handler: ({ ctx, input }) => getProduct(ctx, input.id),
});

export const PATCH = endpoint({
  access: "seller",
  input: updateProductSchema,
  handler: ({ ctx, input }) => updateProduct(ctx, input),
});

export const DELETE = endpoint({
  access: "seller",
  input: deleteProductSchema,
  handler: ({ ctx, input }) => deleteProduct(ctx, input.id),
});
