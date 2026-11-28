import { endpoint } from "@/server/api/http";
import { createProductVariation, listProductVariations } from "@/server/services/product";
import { createProductVariationSchema } from "@/validation/product/variation";

export const GET = endpoint({
  access: "public",
  handler: ({ ctx }) => listProductVariations(ctx),
});

export const POST = endpoint({
  access: "seller",
  input: createProductVariationSchema,
  status: 201,
  handler: ({ ctx, input }) => createProductVariation(ctx, input),
});
