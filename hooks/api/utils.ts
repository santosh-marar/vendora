"use client";

import {
  useMutation,
  useQueryClient,
  type QueryKey,
  type UseMutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query";

import type { ApiError } from "@/lib/api-client";

/** Extra options a caller may pass to a query hook. */
export type QueryOptions<T> = Omit<
  UseQueryOptions<T, ApiError>,
  "queryKey" | "queryFn"
>;

/** Extra options a caller may pass to a mutation hook. */
export type MutationOptions<TData, TVars> = Omit<
  UseMutationOptions<TData, ApiError, TVars>,
  "mutationFn"
>;

/** Resolves a service function's return type, e.g. `Data<typeof getCart>`. */
export type Data<F extends (...args: any[]) => unknown> = Awaited<
  ReturnType<F>
>;

/**
 * `useMutation` that invalidates the given query keys after success, then runs
 * the caller's own `onSuccess`.
 */
export function useApiMutation<TData, TVars>(
  mutationFn: (vars: TVars) => Promise<TData>,
  invalidates: QueryKey[],
  options?: MutationOptions<TData, TVars>
) {
  const queryClient = useQueryClient();

  return useMutation<TData, ApiError, TVars>({
    ...options,
    mutationFn,
    onSuccess: async (...args) => {
      await Promise.all(
        invalidates.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        )
      );
      return options?.onSuccess?.(...args);
    },
  });
}
