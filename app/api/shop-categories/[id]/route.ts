import { endpoint, idParam } from "@/server/api/http";
import { deleteShopCategory, getShopCategory, updateShopCategory } from "@/server/services/shop";
import { shopCategoryDeleteSchema, shopCategoryUpdateSchema } from "@/validation/shop-category";

export const GET = endpoint({
  access: "public",
  input: idParam,
  handler: ({ ctx, input }) => getShopCategory(ctx, input.id),
});

export const PATCH = endpoint({
  access: "admin",
  input: shopCategoryUpdateSchema,
  handler: ({ ctx, input }) => updateShopCategory(ctx, input),
});

export const DELETE = endpoint({
  access: "admin",
  input: shopCategoryDeleteSchema,
  handler: ({ ctx, input }) => deleteShopCategory(ctx, input.id),
});
