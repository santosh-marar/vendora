import { endpoint } from "@/server/api/http";
import { toggleWishlistItem, toggleWishlistSchema } from "@/server/services/cart";

/** Add the item to the wishlist, or remove it if it is already there. */
export const POST = endpoint({
  access: "user",
  input: toggleWishlistSchema,
  handler: ({ ctx, input }) => toggleWishlistItem(ctx, input),
});
