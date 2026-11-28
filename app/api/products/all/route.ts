import { endpoint } from "@/server/api/http";
import { listAllProducts, listProductsQuery } from "@/server/services/product";

/** Every product with shop and full variation attributes. */
export const GET = endpoint({
  access: "public",
  input: listProductsQuery,
  handler: ({ ctx, input }) => listAllProducts(ctx, input),
});
