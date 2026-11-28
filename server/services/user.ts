import { Prisma } from "@prisma/client";
import { z } from "zod";

import type { QueryInput } from "@/lib/api-client";

import {
  conflict,
  forbidden,
  notFound,
  q,
  unauthorized,
  type AuthedCtx,
} from "@/server/api/http";
import { notify } from "@/server/services/notification";

export const listUsersQuery = z.object({
  page: q.int().positive().default(1),
  pageSize: q.int().positive().default(10),
  sortBy: z.enum(["name", "email", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().optional(),
  filters: z
    .object({
      role: z.string().optional(),
      hasVerifiedEmail: q.bool().optional(),
      createdAfter: q.date().optional(),
      createdBefore: q.date().optional(),
    })
    .optional(),
});

export type ListUsersQuery = QueryInput<z.output<typeof listUsersQuery>>;

export const userRoleSchema = z.object({
  id: z.string(),
  roleId: z.string(),
});

const checkRolePermissions = async (ctx: AuthedCtx, roleId: string) => {
  const currentUserRoles = await ctx.db.userRole.findMany({
    where: { userId: ctx.session.user.id },
    include: { role: true },
  });

  const isSuperAdmin = currentUserRoles.some(
    (userRole) => userRole.role.name === "super_admin"
  );
  const isAdmin = currentUserRoles.some(
    (userRole) => userRole.role.name === "admin"
  );

  const targetRole = await ctx.db.role.findUnique({ where: { id: roleId } });

  if (!targetRole) throw notFound("Role not found");

  if (targetRole.name === "super_admin" && !isSuperAdmin) {
    throw forbidden("Only super_admin can manage super_admin roles");
  }
  if (targetRole.name === "admin" && !isSuperAdmin) {
    throw forbidden("Only super_admin can manage admin roles");
  }
  if (targetRole.name === "seller" && !isAdmin && !isSuperAdmin) {
    throw forbidden("Only super_admin or admin can manage seller roles");
  }
  if (targetRole.name === "user" && !isAdmin && !isSuperAdmin) {
    throw forbidden("Only admin or super_admin can manage user roles");
  }

  return targetRole;
};

export async function getMyProfile(ctx: AuthedCtx) {
  return ctx.db.user.findUnique({ where: { id: ctx.session.user.id } });
}

export async function listUsers(
  ctx: AuthedCtx,
  input: z.output<typeof listUsersQuery>
) {
  const { page, pageSize, sortBy, sortOrder, search, filters } = input;

  const conditions: Prisma.UserWhereInput[] = [];

  if (search) {
    conditions.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phoneNumber: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  if (filters?.role) {
    conditions.push({ roles: { some: { role: { name: filters.role } } } });
  }

  if (filters?.hasVerifiedEmail !== undefined) {
    conditions.push({
      emailVerified: filters.hasVerifiedEmail,
    });
  }

  if (filters?.createdAfter) {
    conditions.push({ createdAt: { gte: filters.createdAfter } });
  }
  if (filters?.createdBefore) {
    conditions.push({ createdAt: { lte: filters.createdBefore } });
  }

  const where: Prisma.UserWhereInput =
    conditions.length > 0 ? { AND: conditions } : {};

  const total = await ctx.db.user.count({ where });

  const users = await ctx.db.user.findMany({
    where,
    include: {
      roles: { include: { role: { select: { id: true, name: true } } } },
      address: true,
      _count: { select: { posts: true, shops: true, order: true } },
    },
    orderBy: { [sortBy]: sortOrder },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const availableRoles = await ctx.db.role.findMany({
    select: { id: true, name: true, _count: { select: { userRoles: true } } },
  });

  const transformedUsers = users.map((user) => {
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  });

  return {
    users: transformedUsers,
    metadata: {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasNextPage: page * pageSize < total,
      hasPreviousPage: page > 1,
    },
    filters: {
      roles: availableRoles.map((role) => ({
        id: role.id,
        name: role.name,
        userCount: role._count.userRoles,
      })),
    },
  };
}

export async function getUserById(ctx: AuthedCtx, id: string) {
  const user = await ctx.db.user.findUnique({
    where: { id },
    include: {
      roles: { include: { role: { select: { id: true, name: true } } } },
    },
  });

  if (!user) throw notFound("User not found");

  return {
    ...user,
    roles: user.roles.map((userRole) => userRole.role),
  };
}

export async function listRoles(ctx: AuthedCtx) {
  return ctx.db.role.findMany();
}

export async function addUserRole(
  ctx: AuthedCtx,
  input: z.output<typeof userRoleSchema>
) {
  const targetRole = await checkRolePermissions(ctx, input.roleId);

  const existingRole = await ctx.db.userRole.findUnique({
    where: { userId_roleId: { userId: input.id, roleId: input.roleId } },
  });

  if (existingRole) throw conflict("User already has this role");

  await ctx.db.userRole.create({
    data: { userId: input.id, roleId: input.roleId },
  });

  await notify(ctx.db, {
    userId: input.id,
    type: "ROLE_CHANGED",
    title: `You are now a ${targetRole.name}`,
    message:
      targetRole.name === "seller"
        ? "Your seller account is active. Open your seller dashboard to set up your shop."
        : `The ${targetRole.name} role was added to your account.`,
    link: targetRole.name === "seller" ? "/seller" : undefined,
  });

  return {
    success: true,
    message: `Role ${targetRole.name} added successfully`,
  };
}

export async function removeUserRole(
  ctx: AuthedCtx,
  input: z.output<typeof userRoleSchema>
) {
  const targetRole = await checkRolePermissions(ctx, input.roleId);

  if (targetRole.name === "user") {
    throw unauthorized("User have at least one role");
  }

  try {
    await ctx.db.userRole.delete({
      where: { userId_roleId: { userId: input.id, roleId: input.roleId } },
    });
  } catch {
    throw notFound("User does not have this role");
  }

  return {
    success: true,
    message: `Role ${targetRole.name} removed successfully`,
  };
}
