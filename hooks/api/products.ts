"use client";

import { useQuery } from "@tanstack/react-query";
import type { z } from "zod";

import { api } from "@/lib/api-client";
import type {
  createProductVariation,
  getProduct,
  listAllProducts,
  ListProductsQuery,
  listProductCategories,
  ListShopProductsQuery,
  listShopProducts,
  listStorefrontProducts,
  upsertVariationAttributes,
  AttributeType,
  createProduct,
  updateProduct,
  createProductCategory,
  updateProductCategory,
  deleteProductVariation,
} from "@/server/services/product";
import type {
  createProductCategorySchema,
  updateProductCategorySchema,
} from "@/validation/product/category";
import type {
  createProductSchema,
  updateProductSchema,
} from "@/validation/product/product";
import type { createProductVariationSchema } from "@/validation/product/variation";

import {
  useApiMutation,
  type Data,
  type MutationOptions,
  type QueryOptions,
} from "./utils";

export const productKeys = {
  all: ["products"] as const,
  storefront: (q: ListProductsQuery) => ["products", "storefront", q] as const,
  everything: (q: ListProductsQuery) => ["products", "all", q] as const,
  shop: (q: ListShopProductsQuery) => ["products", "shop", q] as const,
  detail: (id: string) => ["products", "detail", id] as const,
  categories: ["product-categories"] as const,
};

/* --------------------------------- Products -------------------------------- */

/** `GET /api/products` — storefront listing. */
export function useStorefrontProducts(
  query: ListProductsQuery,
  options?: QueryOptions<Data<typeof listStorefrontProducts>>
) {
  return useQuery({
    ...options,
    queryKey: productKeys.storefront(query),
    queryFn: ({ signal }) => api.get<Data<typeof listStorefrontProducts>>(`/products`, query, signal),
  });
}

/** `GET /api/products/all` */
export function useAllProducts(
  query: ListProductsQuery,
  options?: QueryOptions<Data<typeof listAllProducts>>
) {
  return useQuery({
    ...options,
    queryKey: productKeys.everything(query),
    queryFn: ({ signal }) => api.get<Data<typeof listAllProducts>>(`/products/all`, query, signal),
  });
}

/** `GET /api/shops/:shopId/products` — seller listing. */
export function useShopProducts(
  { shopId, ...query }: ListShopProductsQuery,
  options?: QueryOptions<Data<typeof listShopProducts>>
) {
  return useQuery({
    ...options,
    queryKey: productKeys.shop({ shopId, ...query }),
    queryFn: ({ signal }) =>
      api.get<Data<typeof listShopProducts>>(`/shops/${shopId}/products`, query, signal),
  });
}

/** `GET /api/products/:id` */
export function useProduct(
  id: string,
  options?: QueryOptions<Data<typeof getProduct>>
) {
  return useQuery({
    ...options,
    queryKey: productKeys.detail(id),
    queryFn: ({ signal }) => api.get<Data<typeof getProduct>>(`/products/${id}`, undefined, signal),
  });
}

export function useCreateProduct(
  options?: MutationOptions<
    Data<typeof createProduct>,
    z.input<typeof createProductSchema>
  >
) {
  return useApiMutation(
    (body) => api.post(`/products`, body),
    [productKeys.all],
    options
  );
}

export function useUpdateProduct(
  options?: MutationOptions<
    Data<typeof updateProduct>,
    z.input<typeof updateProductSchema>
  >
) {
  return useApiMutation(
    ({ id, ...body }) => api.patch(`/products/${id}`, body),
    [productKeys.all],
    options
  );
}

export function useDeleteProduct(
  options?: MutationOptions<{ success: boolean }, { id: string }>
) {
  return useApiMutation(
    ({ id }) => api.delete(`/products/${id}`),
    [productKeys.all],
    options
  );
}

/* ---------------------------- Product categories --------------------------- */

/** `GET /api/product-categories` */
export function useProductCategories(
  options?: QueryOptions<Data<typeof listProductCategories>>
) {
  return useQuery({
    ...options,
    queryKey: productKeys.categories,
    queryFn: ({ signal }) =>
      api.get<Data<typeof listProductCategories>>(
        `/product-categories`,
        undefined,
        signal
      ),
  });
}

export function useCreateProductCategory(
  options?: MutationOptions<
    Data<typeof createProductCategory>,
    z.input<typeof createProductCategorySchema>
  >
) {
  return useApiMutation(
    (body) => api.post(`/product-categories`, body),
    [productKeys.categories],
    options
  );
}

export function useUpdateProductCategory(
  options?: MutationOptions<
    Data<typeof updateProductCategory>,
    z.input<typeof updateProductCategorySchema>
  >
) {
  return useApiMutation(
    ({ id, ...body }) => api.patch(`/product-categories/${id}`, body),
    [productKeys.categories],
    options
  );
}

export function useDeleteProductCategory(
  options?: MutationOptions<{ success: boolean }, { id: string }>
) {
  return useApiMutation(
    ({ id }) => api.delete(`/product-categories/${id}`),
    [productKeys.categories],
    options
  );
}

/* ---------------------------- Product variations --------------------------- */

export function useCreateProductVariation(
  options?: MutationOptions<
    Data<typeof createProductVariation>,
    z.input<typeof createProductVariationSchema>
  >
) {
  return useApiMutation(
    (body) => api.post(`/product-variations`, body),
    [productKeys.all],
    options
  );
}

export function useDeleteProductVariation(
  options?: MutationOptions<Data<typeof deleteProductVariation>, { id: string }>
) {
  return useApiMutation(
    ({ id }) => api.delete(`/product-variations/${id}`),
    [productKeys.all],
    options
  );
}

/** `PUT /api/product-variations/:id/attributes/:type` */
export function useUpsertVariationAttributes<
  TAttributes = Record<string, unknown>,
>(
  type: AttributeType,
  options?: MutationOptions<
    Data<typeof upsertVariationAttributes>,
    { productVariationId: string; attributes: TAttributes }
  >
) {
  return useApiMutation(
    ({ productVariationId, attributes }) =>
      api.put(`/product-variations/${productVariationId}/attributes/${type}`, {
        attributes,
      }),
    [productKeys.all],
    options
  );
}
