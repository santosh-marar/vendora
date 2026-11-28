"use client";

import { useQuery } from "@tanstack/react-query";
import type { z } from "zod";

import { api } from "@/lib/api-client";
import type {
  createDiscount,
  createDiscountSchema,
  deleteDiscount,
  listSellerDiscounts,
  ListSellerDiscountsQuery,
  listSellerVariationDiscounts,
} from "@/server/services/discount";

import { productKeys } from "./products";
import {
  useApiMutation,
  type Data,
  type MutationOptions,
  type QueryOptions,
} from "./utils";

export const discountKeys = {
  all: ["discounts"] as const,
  seller: (q: ListSellerDiscountsQuery) => ["discounts", "seller", q] as const,
  sellerVariations: ["discounts", "seller-variations"] as const,
};

/** `GET /api/seller/discounts` */
export function useSellerDiscounts(
  query: ListSellerDiscountsQuery,
  options?: QueryOptions<Data<typeof listSellerDiscounts>>
) {
  return useQuery({
    ...options,
    queryKey: discountKeys.seller(query),
    queryFn: ({ signal }) => api.get<Data<typeof listSellerDiscounts>>(`/seller/discounts`, query, signal),
  });
}

/** `GET /api/seller/discount-variations` */
export function useSellerVariationDiscounts(
  options?: QueryOptions<Data<typeof listSellerVariationDiscounts>>
) {
  return useQuery({
    ...options,
    queryKey: discountKeys.sellerVariations,
    queryFn: ({ signal }) =>
      api.get<Data<typeof listSellerVariationDiscounts>>(`/seller/discount-variations`, undefined, signal),
  });
}

export function useCreateDiscount(
  options?: MutationOptions<
    Data<typeof createDiscount>,
    z.input<typeof createDiscountSchema>
  >
) {
  return useApiMutation(
    (body) => api.post(`/discounts`, body),
    [discountKeys.all],
    options
  );
}

export function useDeleteDiscount(
  options?: MutationOptions<Data<typeof deleteDiscount>, { id: string }>
) {
  return useApiMutation(
    ({ id }) => api.delete(`/discounts/${id}`),
    [discountKeys.all, productKeys.all],
    options
  );
}

type VariationDiscountVars = { discountId: string; variationIds: string[] };

export function useAddVariationDiscounts(
  options?: MutationOptions<{ success: boolean }, VariationDiscountVars>
) {
  return useApiMutation(
    ({ discountId, variationIds }) =>
      api.post(`/discounts/${discountId}/variations`, { variationIds }),
    [discountKeys.all, productKeys.all],
    options
  );
}

export function useRemoveVariationDiscounts(
  options?: MutationOptions<{ success: boolean }, VariationDiscountVars>
) {
  return useApiMutation(
    ({ discountId, variationIds }) =>
      api.delete(`/discounts/${discountId}/variations`, { variationIds }),
    [discountKeys.all, productKeys.all],
    options
  );
}
