import { endpoint } from "@/server/api/http";
import { createProductCategory, listProductCategories } from "@/server/services/product";
import { createProductCategorySchema } from "@/validation/product/category";

export const GET = endpoint({
  access: "public",
  handler: ({ ctx }) => listProductCategories(ctx),
});

export const POST = endpoint({
  access: "admin",
  input: createProductCategorySchema,
  status: 201,
  handler: ({ ctx, input }) => createProductCategory(ctx, input),
});
