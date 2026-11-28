"use client";

import { customSessionClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { auth } from "@/server/auth";

export const authClient = createAuthClient({
  plugins: [customSessionClient<typeof auth>()],
});

/**
 * Current session with a NextAuth-style `status`, so components can check
 * `status === "authenticated"` / `session.data?.user`.
 */
export function useSession() {
  const { data, isPending, error, refetch } = authClient.useSession();
  const status = isPending
    ? "loading"
    : data
      ? "authenticated"
      : "unauthenticated";
  return { data, status, error, refetch } as const;
}

export function signInWithGoogle(callbackURL = "/") {
  return authClient.signIn.social({ provider: "google", callbackURL });
}

export async function signOut() {
  await authClient.signOut();
  // Full reload clears every cached query that belonged to the old user
  window.location.href = "/";
}
