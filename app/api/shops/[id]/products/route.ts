import { z } from "zod";

import { endpoint } from "@/server/api/http";
import { listShopProducts, listShopProductsQuery } from "@/server/services/product";

const query = listShopProductsQuery
  .omit({ shopId: true })
  .extend({ id: z.string().ulid() });

/** Seller listing of the products in one shop. */
export const GET = endpoint({
  access: "seller",
  input: query,
  handler: ({ ctx, input: { id, ...rest } }) =>
    listShopProducts(ctx, { ...rest, shopId: id }),
});
