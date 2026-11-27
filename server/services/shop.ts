import { z } from "zod";

import {
  conflict,
  notFound,
  type AuthedCtx,
  type Ctx,
} from "@/server/api/http";
import { isAdminOrShopOwner } from "@/lib/auth";
import { shopSchema, shopUpdateSchema } from "@/validation/shop";
import {
  shopCategorySchema,
  shopCategoryUpdateSchema,
} from "@/validation/shop-category";

/* ------------------------------- Shop categories ------------------------------ */

export async function listShopCategories(ctx: Ctx) {
  return ctx.db.shopCategory.findMany();
}

export async function getShopCategory(ctx: Ctx, id: string) {
  const category = await ctx.db.shopCategory.findUnique({ where: { id } });
  if (!category) throw notFound("Shop category not found");
  return category;
}

export async function createShopCategory(
  ctx: AuthedCtx,
  input: z.output<typeof shopCategorySchema>
) {
  return ctx.db.shopCategory.create({
    data: { name: input.name, description: input.description },
  });
}

export async function updateShopCategory(
  ctx: AuthedCtx,
  input: z.output<typeof shopCategoryUpdateSchema>
) {
  const { id, name, description } = input;
  return ctx.db.shopCategory.update({
    where: { id },
    data: { name, description },
  });
}

export async function deleteShopCategory(ctx: AuthedCtx, id: string) {
  return ctx.db.shopCategory.delete({ where: { id } });
}

/* ------------------------------------ Shops ----------------------------------- */

export async function createShop(
  ctx: AuthedCtx,
  input: z.output<typeof shopSchema>
) {
  const ownerId = ctx.session.user.id as string;

  const existingShop = await ctx.db.shop.findFirst({ where: { ownerId } });
  if (existingShop) throw conflict("Shop already exists");

  return ctx.db.shop.create({ data: { ...input, ownerId } });
}

export async function listShops(ctx: AuthedCtx) {
  return ctx.db.shop.findMany({
    include: {
      shopCategory: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function listMyShops(ctx: AuthedCtx) {
  return ctx.db.shop.findMany({
    where: { ownerId: ctx.session.user.id },
    include: { shopCategory: { select: { id: true, name: true } } },
  });
}

export async function updateShop(
  ctx: AuthedCtx,
  input: z.output<typeof shopUpdateSchema>
) {
  const { id, ...data } = input;
  await isAdminOrShopOwner(
    { id: ctx.session.user.id!, role: ctx.session.user.role },
    id
  );
  return ctx.db.shop.update({ where: { id }, data });
}

export async function deleteShop(ctx: AuthedCtx, id: string) {
  await isAdminOrShopOwner(
    { id: ctx.session.user.id!, role: ctx.session.user.role },
    id
  );
  return ctx.db.shop.delete({ where: { id } });
}
