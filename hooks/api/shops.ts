"use client";

import { useQuery } from "@tanstack/react-query";
import type { z } from "zod";

import { api } from "@/lib/api-client";
import type {
  createShop,
  createShopCategory,
  deleteShop,
  deleteShopCategory,
  listMyShops,
  listShopCategories,
  listShops,
  updateShop,
  updateShopCategory,
} from "@/server/services/shop";
import type { shopSchema, shopUpdateSchema } from "@/validation/shop";
import type {
  shopCategorySchema,
  shopCategoryUpdateSchema,
} from "@/validation/shop-category";

import {
  useApiMutation,
  type Data,
  type MutationOptions,
  type QueryOptions,
} from "./utils";

export const shopKeys = {
  all: ["shops"] as const,
  mine: ["shops", "mine"] as const,
  categories: ["shop-categories"] as const,
};

/* ----------------------------------- Shops --------------------------------- */

/** `GET /api/shops` — admin listing. */
export function useShops(options?: QueryOptions<Data<typeof listShops>>) {
  return useQuery({
    ...options,
    queryKey: shopKeys.all,
    queryFn: ({ signal }) => api.get<Data<typeof listShops>>(`/shops`, undefined, signal),
  });
}

/** `GET /api/me/shops` */
export function useMyShops(options?: QueryOptions<Data<typeof listMyShops>>) {
  return useQuery({
    ...options,
    queryKey: shopKeys.mine,
    queryFn: ({ signal }) => api.get<Data<typeof listMyShops>>(`/me/shops`, undefined, signal),
  });
}

export function useCreateShop(
  options?: MutationOptions<Data<typeof createShop>, z.input<typeof shopSchema>>
) {
  return useApiMutation(
    (body) => api.post(`/shops`, body),
    [shopKeys.all],
    options
  );
}

export function useUpdateShop(
  options?: MutationOptions<
    Data<typeof updateShop>,
    z.input<typeof shopUpdateSchema>
  >
) {
  return useApiMutation(
    ({ id, ...body }) => api.patch(`/shops/${id}`, body),
    [shopKeys.all],
    options
  );
}

export function useDeleteShop(
  options?: MutationOptions<Data<typeof deleteShop>, { id: string }>
) {
  return useApiMutation(
    ({ id }) => api.delete(`/shops/${id}`),
    [shopKeys.all],
    options
  );
}

/* ------------------------------ Shop categories ---------------------------- */

/** `GET /api/shop-categories` */
export function useShopCategories(
  options?: QueryOptions<Data<typeof listShopCategories>>
) {
  return useQuery({
    ...options,
    queryKey: shopKeys.categories,
    queryFn: ({ signal }) => api.get<Data<typeof listShopCategories>>(`/shop-categories`, undefined, signal),
  });
}

export function useCreateShopCategory(
  options?: MutationOptions<
    Data<typeof createShopCategory>,
    z.input<typeof shopCategorySchema>
  >
) {
  return useApiMutation(
    (body) => api.post(`/shop-categories`, body),
    [shopKeys.categories],
    options
  );
}

export function useUpdateShopCategory(
  options?: MutationOptions<
    Data<typeof updateShopCategory>,
    z.input<typeof shopCategoryUpdateSchema>
  >
) {
  return useApiMutation(
    ({ id, ...body }) => api.patch(`/shop-categories/${id}`, body),
    [shopKeys.categories],
    options
  );
}

export function useDeleteShopCategory(
  options?: MutationOptions<Data<typeof deleteShopCategory>, { id: string }>
) {
  return useApiMutation(
    ({ id }) => api.delete(`/shop-categories/${id}`),
    [shopKeys.categories],
    options
  );
}
