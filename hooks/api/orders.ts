"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type {
  createOrder,
  CreateOrderInput,
  getMyOrder,
  listMyOrders,
  listOrders,
  ListOrdersQuery,
  listSellerOrders,
  ListSellerOrdersQuery,
  updateOrder,
  updateOrderSchema,
} from "@/server/services/order";
import type {
  updatePayment,
  updatePaymentSchema,
} from "@/server/services/payment";
import type { z } from "zod";

import { cartKeys } from "./cart";
import {
  useApiMutation,
  type Data,
  type MutationOptions,
  type QueryOptions,
} from "./utils";

export const orderKeys = {
  all: ["orders"] as const,
  mine: ["orders", "mine"] as const,
  myOrder: (id: string) => ["orders", "mine", id] as const,
  admin: (q: ListOrdersQuery) => ["orders", "admin", q] as const,
  seller: (q: ListSellerOrdersQuery) => ["orders", "seller", q] as const,
};

/** `GET /api/me/orders` */
export function useMyOrders(options?: QueryOptions<Data<typeof listMyOrders>>) {
  return useQuery({
    ...options,
    queryKey: orderKeys.mine,
    queryFn: ({ signal }) => api.get<Data<typeof listMyOrders>>(`/me/orders`, undefined, signal),
  });
}

/** `GET /api/me/orders/:id` */
export function useMyOrder(
  id: string,
  options?: QueryOptions<Data<typeof getMyOrder>>
) {
  return useQuery({
    ...options,
    queryKey: orderKeys.myOrder(id),
    queryFn: ({ signal }) => api.get<Data<typeof getMyOrder>>(`/me/orders/${id}`, undefined, signal),
  });
}

/** `GET /api/orders` — admin listing. */
export function useAdminOrders(
  query: ListOrdersQuery,
  options?: QueryOptions<Data<typeof listOrders>>
) {
  return useQuery({
    ...options,
    queryKey: orderKeys.admin(query),
    queryFn: ({ signal }) => api.get<Data<typeof listOrders>>(`/orders`, query, signal),
  });
}

/** `GET /api/seller/orders` */
export function useSellerOrders(
  query: ListSellerOrdersQuery,
  options?: QueryOptions<Data<typeof listSellerOrders>>
) {
  return useQuery({
    ...options,
    queryKey: orderKeys.seller(query),
    queryFn: ({ signal }) => api.get<Data<typeof listSellerOrders>>(`/seller/orders`, query, signal),
  });
}

export function useCreateOrder(
  options?: MutationOptions<Data<typeof createOrder>, CreateOrderInput>
) {
  return useApiMutation(
    (body) => api.post(`/orders`, body),
    [orderKeys.all, cartKeys.cart],
    options
  );
}

export function useUpdateOrder(
  options?: MutationOptions<
    Data<typeof updateOrder>,
    z.input<typeof updateOrderSchema>
  >
) {
  return useApiMutation(
    ({ id, ...body }) => api.patch(`/orders/${id}`, body),
    [orderKeys.all],
    options
  );
}

export function useUpdatePayment(
  options?: MutationOptions<
    Data<typeof updatePayment>,
    z.input<typeof updatePaymentSchema>
  >
) {
  return useApiMutation(
    ({ id, ...body }) => api.patch(`/payments/${id}`, body),
    [orderKeys.all],
    options
  );
}
