"use client";

import { useQuery } from "@tanstack/react-query";
import type { z } from "zod";

import { api } from "@/lib/api-client";
import type {
  addCartItem,
  addCartItemSchema,
  getCart,
  getWishlist,
  moveToCartSchema,
  removeCartItem,
  toggleWishlistItem,
  toggleWishlistSchema,
  updateCartItem,
} from "@/server/services/cart";

import {
  useApiMutation,
  type Data,
  type MutationOptions,
  type QueryOptions,
} from "./utils";

export const cartKeys = {
  cart: ["cart"] as const,
  wishlist: ["wishlist"] as const,
};

/* ----------------------------------- Cart ---------------------------------- */

/** `GET /api/me/cart` */
export function useCart(options?: QueryOptions<Data<typeof getCart>>) {
  return useQuery({
    ...options,
    queryKey: cartKeys.cart,
    queryFn: ({ signal }) => api.get<Data<typeof getCart>>(`/me/cart`, undefined, signal),
  });
}

export function useAddCartItem(
  options?: MutationOptions<
    Data<typeof addCartItem>,
    z.input<typeof addCartItemSchema>
  >
) {
  return useApiMutation(
    (body) => api.post(`/me/cart/items`, body),
    [cartKeys.cart],
    options
  );
}

export function useUpdateCartItem(
  options?: MutationOptions<
    Data<typeof updateCartItem>,
    { cartItemId: string; quantity: number }
  >
) {
  return useApiMutation(
    ({ cartItemId, quantity }) =>
      api.patch(`/me/cart/items/${cartItemId}`, { quantity }),
    [cartKeys.cart],
    options
  );
}

export function useRemoveCartItem(
  options?: MutationOptions<Data<typeof removeCartItem>, { cartItemId: string }>
) {
  return useApiMutation(
    ({ cartItemId }) => api.delete(`/me/cart/items/${cartItemId}`),
    [cartKeys.cart],
    options
  );
}

/* --------------------------------- Wishlist -------------------------------- */

/** `GET /api/me/wishlist` */
export function useWishlist(options?: QueryOptions<Data<typeof getWishlist>>) {
  return useQuery({
    ...options,
    queryKey: cartKeys.wishlist,
    queryFn: ({ signal }) => api.get<Data<typeof getWishlist>>(`/me/wishlist`, undefined, signal),
  });
}

export function useToggleWishlistItem(
  options?: MutationOptions<
    Data<typeof toggleWishlistItem>,
    z.input<typeof toggleWishlistSchema>
  >
) {
  return useApiMutation(
    (body) => api.post(`/me/wishlist/toggle`, body),
    [cartKeys.wishlist],
    options
  );
}

export function useMoveWishlistItemToCart(
  options?: MutationOptions<{ success: boolean }, z.input<typeof moveToCartSchema>>
) {
  return useApiMutation(
    (body) => api.post(`/me/wishlist/move-to-cart`, body),
    [cartKeys.wishlist, cartKeys.cart],
    options
  );
}
