import { endpoint } from "@/server/api/http";
import { createProduct, listProductsQuery, listStorefrontProducts } from "@/server/services/product";
import { createProductSchema } from "@/validation/product/product";

/** Storefront product listing (only products with attributed variations). */
export const GET = endpoint({
  access: "public",
  input: listProductsQuery,
  handler: ({ ctx, input }) => listStorefrontProducts(ctx, input),
});

export const POST = endpoint({
  access: "seller",
  input: createProductSchema,
  status: 201,
  handler: ({ ctx, input }) => createProduct(ctx, input),
});
