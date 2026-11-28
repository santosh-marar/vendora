"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type {
  addUserRole,
  getMyProfile,
  getUserById,
  listRoles,
  listUsers,
  ListUsersQuery,
  removeUserRole,
} from "@/server/services/user";

import {
  useApiMutation,
  type Data,
  type MutationOptions,
  type QueryOptions,
} from "./utils";

export const userKeys = {
  all: ["users"] as const,
  list: (q: ListUsersQuery) => ["users", "list", q] as const,
  detail: (id: string) => ["users", "detail", id] as const,
  me: ["me"] as const,
  roles: ["roles"] as const,
};

/**
 * `GET /api/me`. Signed-in data uses plain (non-suspense) queries: a suspense
 * query also runs during server rendering, where the browser's session
 * cookie isn't sent, so it would fail with 401.
 */
export function useMyProfile() {
  return useQuery({
    queryKey: userKeys.me,
    queryFn: ({ signal }) =>
      api.get<Data<typeof getMyProfile>>(`/me`, undefined, signal),
  });
}

/** `GET /api/users` — admin listing. */
export function useUsers(
  query: ListUsersQuery,
  options?: QueryOptions<Data<typeof listUsers>>
) {
  return useQuery({
    ...options,
    queryKey: userKeys.list(query),
    queryFn: ({ signal }) => api.get<Data<typeof listUsers>>(`/users`, query, signal),
  });
}

/** `GET /api/users/:id` */
export function useUser(
  id: string,
  options?: QueryOptions<Data<typeof getUserById>>
) {
  return useQuery({
    ...options,
    queryKey: userKeys.detail(id),
    queryFn: ({ signal }) => api.get<Data<typeof getUserById>>(`/users/${id}`, undefined, signal),
  });
}

/** `GET /api/roles` */
export function useRoles(options?: QueryOptions<Data<typeof listRoles>>) {
  return useQuery({
    ...options,
    queryKey: userKeys.roles,
    queryFn: ({ signal }) => api.get<Data<typeof listRoles>>(`/roles`, undefined, signal),
  });
}

type RoleVars = { userId: string; roleId: string };

export function useAddUserRole(
  options?: MutationOptions<Data<typeof addUserRole>, RoleVars>
) {
  return useApiMutation(
    ({ userId, roleId }) => api.post(`/users/${userId}/roles`, { roleId }),
    [userKeys.all],
    options
  );
}

export function useRemoveUserRole(
  options?: MutationOptions<Data<typeof removeUserRole>, RoleVars>
) {
  return useApiMutation(
    ({ userId, roleId }) => api.delete(`/users/${userId}/roles/${roleId}`),
    [userKeys.all],
    options
  );
}
