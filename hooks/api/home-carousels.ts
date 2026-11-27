"use client";

import { useQuery } from "@tanstack/react-query";
import type { z } from "zod";

import { api } from "@/lib/api-client";
import type {
  createHomeCarousel,
  deleteHomeCarousel,
  listHomeCarousels,
  updateHomeCarousel,
} from "@/server/services/home-carousel";
import type {
  addHomeCarouselSchema,
  updateHomeCarouselSchema,
} from "@/validation/home-carousel";

import {
  useApiMutation,
  type Data,
  type MutationOptions,
  type QueryOptions,
} from "./utils";

export const homeCarouselKeys = { all: ["home-carousels"] as const };

/** `GET /api/home-carousels` */
export function useHomeCarousels(
  options?: QueryOptions<Data<typeof listHomeCarousels>>
) {
  return useQuery({
    ...options,
    queryKey: homeCarouselKeys.all,
    queryFn: ({ signal }) => api.get<Data<typeof listHomeCarousels>>(`/home-carousels`, undefined, signal),
  });
}

export function useCreateHomeCarousel(
  options?: MutationOptions<
    Data<typeof createHomeCarousel>,
    z.input<typeof addHomeCarouselSchema>
  >
) {
  return useApiMutation(
    (body) => api.post(`/home-carousels`, body),
    [homeCarouselKeys.all],
    options
  );
}

export function useUpdateHomeCarousel(
  options?: MutationOptions<
    Data<typeof updateHomeCarousel>,
    z.input<typeof updateHomeCarouselSchema>
  >
) {
  return useApiMutation(
    ({ id, ...body }) => api.patch(`/home-carousels/${id}`, body),
    [homeCarouselKeys.all],
    options
  );
}

export function useDeleteHomeCarousel(
  options?: MutationOptions<Data<typeof deleteHomeCarousel>, { id: string }>
) {
  return useApiMutation(
    ({ id }) => api.delete(`/home-carousels/${id}`),
    [homeCarouselKeys.all],
    options
  );
}
