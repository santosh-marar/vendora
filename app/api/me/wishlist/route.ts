import { endpoint } from "@/server/api/http";
import { deleteWishlist, getWishlist } from "@/server/services/cart";

export const GET = endpoint({
  access: "user",
  handler: ({ ctx }) => getWishlist(ctx),
});

export const DELETE = endpoint({
  access: "user",
  handler: ({ ctx }) => deleteWishlist(ctx),
});
