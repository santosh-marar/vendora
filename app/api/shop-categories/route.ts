import { endpoint } from "@/server/api/http";
import { createShopCategory, listShopCategories } from "@/server/services/shop";
import { shopCategorySchema } from "@/validation/shop-category";

export const GET = endpoint({
  access: "public",
  handler: ({ ctx }) => listShopCategories(ctx),
});

export const POST = endpoint({
  access: "admin",
  input: shopCategorySchema,
  status: 201,
  handler: ({ ctx, input }) => createShopCategory(ctx, input),
});
