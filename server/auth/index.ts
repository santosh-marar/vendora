import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { customSession } from "better-auth/plugins";
import { headers } from "next/headers";
import { cache } from "react";
import { ulid } from "ulid";

import type { USER_ROLE } from "@/constants";
import { env } from "@/env";
import { db } from "@/server/db";

/** Role names for a user, read fresh from the database on every session read. */
async function getUserRoles(userId: string) {
  const userRoles = await db.userRole.findMany({
    where: { userId },
    select: { role: { select: { name: true } } },
  });
  return userRoles.map((r) => r.role.name as USER_ROLE);
}

/** Gives every new account the default "user" role. */
async function assignDefaultRole(userId: string) {
  const role = await db.role.upsert({
    where: { name: "user" },
    create: { name: "user", description: "Default role for new users" },
    update: {},
  });
  await db.userRole.upsert({
    where: { userId_roleId: { userId, roleId: role.id } },
    create: { userId, roleId: role.id },
    update: {},
  });
}

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  secret: env.BETTER_AUTH_SECRET ?? env.AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,

  socialProviders: {
    google: {
      clientId: env.AUTH_GOOGLE_ID,
      clientSecret: env.AUTH_GOOGLE_SECRET,
    },
  },

  account: {
    // Existing users sign in with the same Google account they used before
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh the expiry at most once a day
  },

  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await assignDefaultRole(user.id);
        },
      },
    },
  },

  advanced: {
    // Keep ULID ids, matching the rest of the schema
    database: { generateId: () => ulid() },
  },

  telemetry: { enabled: false },

  plugins: [
    // Adds `user.role` (array of role names) to every session.
    // Read from the database each time, so role changes apply immediately.
    customSession(async ({ user, session }) => ({
      user: { ...user, role: await getUserRoles(user.id) },
      session,
    })),
    // Must be last: lets server actions set auth cookies
    nextCookies(),
  ],
});

export type Session = NonNullable<
  Awaited<ReturnType<typeof auth.api.getSession>>
>;

/**
 * The current session (or null) for server components, route handlers and
 * the proxy. Cached per request.
 */
export const getSession = cache(async (requestHeaders?: Headers) =>
  auth.api.getSession({ headers: requestHeaders ?? (await headers()) })
);
