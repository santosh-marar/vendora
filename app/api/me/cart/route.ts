import { endpoint } from "@/server/api/http";
import { getCart } from "@/server/services/cart";

export const GET = endpoint({
  access: "user",
  handler: ({ ctx }) => getCart(ctx),
});
