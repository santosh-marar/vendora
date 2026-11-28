import { endpoint } from "@/server/api/http";
import { createShop, listShops } from "@/server/services/shop";
import { shopSchema } from "@/validation/shop";

export const GET = endpoint({
  access: "admin",
  handler: ({ ctx }) => listShops(ctx),
});

export const POST = endpoint({
  access: "seller",
  input: shopSchema,
  status: 201,
  handler: ({ ctx, input }) => createShop(ctx, input),
});
