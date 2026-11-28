import { DiscountScope, DiscountType, Prisma } from "@prisma/client";
import { z } from "zod";

import type { QueryInput } from "@/lib/api-client";

import { isAdminOrShopOwner } from "@/lib/auth";
import { updateVariationPrices } from "@/lib/discount-calculation";
import {
  badRequest,
  forbidden,
  notFound,
  q,
  type AuthedCtx,
} from "@/server/api/http";

/* -------------------------------------------------------------------------- */
/*                                  Schemas                                   */
/* -------------------------------------------------------------------------- */

export const createDiscountSchema = z.object({
  shopId: z.string(),
  name: z.string().min(1),
  description: z.string().optional(),
  discountType: z.nativeEnum(DiscountType),
  discountScope: z.nativeEnum(DiscountScope),
  value: z.number().positive(),
  minPurchase: z.number().positive().optional(),
  minItems: z.number().int().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional().nullable(),
  isActive: z.boolean().optional(),
  allowStacking: z.boolean().optional(),
  priority: z.number().int().positive().optional(),
  buyQuantity: z.number().int().positive().optional(),
  getQuantity: z.number().int().positive().optional(),
  appliedToProductId: z.string().optional(),
  autoApply: z.boolean().optional(),
});

export const updateDiscountSchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  value: z.number().positive().optional(),
  minPurchase: z.number().positive().optional().nullable(),
  minItems: z.number().int().positive().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  endDate: z.date().optional().nullable(),
  isActive: z.boolean().optional(),
  allowStacking: z.boolean().optional(),
  priority: z.number().int().positive().optional(),
  autoApply: z.boolean().optional(),
});

const listFilters = {
  page: q.int().positive().default(1),
  pageSize: q.int().positive().default(10),
  isActive: q.bool().optional(),
  search: z.string().optional(),
  discountType: z.nativeEnum(DiscountType).optional(),
  discountScope: z.nativeEnum(DiscountScope).optional(),
};

export const listDiscountsQuery = z.object({
  ...listFilters,
  shopId: z.string().optional(),
});
export type ListDiscountsQuery = QueryInput<z.output<typeof listDiscountsQuery>>;

export const listSellerDiscountsQuery = z.object(listFilters);
export type ListSellerDiscountsQuery = QueryInput<z.output<typeof listSellerDiscountsQuery>>;

export const toggleDiscountSchema = z.object({
  id: z.string(),
  shopId: z.string(),
});

export const addVariationDiscountsSchema = z.object({
  id: z.string().ulid(),
  variationIds: z.array(z.string().ulid()),
});

export const removeVariationDiscountsSchema = z.object({
  id: z.string(),
  variationIds: z.array(z.string()),
});

export const discountCategoriesSchema = z.object({
  id: z.string(),
  categoryIds: z.array(z.string()),
});

export const cartDiscountSchema = z.object({
  cartId: z.string(),
  discountId: z.string(),
});

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

const sessionUser = (ctx: AuthedCtx) => ({
  id: ctx.session.user.id as string,
  role: ctx.session.user.role,
});

/** Loads a discount and checks the caller is an admin or owns its shop. */
async function findOwnedDiscount(ctx: AuthedCtx, id: string) {
  const discount = await ctx.db.discount.findUnique({
    where: { id },
    select: { shopId: true, discountScope: true, isActive: true },
  });
  if (!discount) throw notFound("Discount not found");

  await isAdminOrShopOwner(sessionUser(ctx), discount.shopId as string);
  return discount;
}

const discountListInclude = {
  ProductVariationDiscounts: {
    include: { variation: { include: { product: true } } },
  },
  categoryDiscounts: { include: { category: true } },
} as const;

async function paginateDiscounts<I extends Prisma.DiscountInclude>(
  ctx: AuthedCtx,
  where: Prisma.DiscountWhereInput,
  page: number,
  pageSize: number,
  include: I
) {
  const [discounts, total, activeCount] = await Promise.all([
    ctx.db.discount.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { priority: "asc" },
      include,
    }),
    ctx.db.discount.count({ where }),
    ctx.db.discount.count({ where: { ...where, isActive: true } }),
  ]);

  return {
    discounts,
    metadata: {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasNextPage: page * pageSize < total,
      hasPreviousPage: page > 1,
    },
    filters: {
      status: [
        { id: "active", name: "Active", count: activeCount },
        { id: "inactive", name: "Inactive", count: total - activeCount },
      ],
    },
  };
}

const textSearch = (search?: string): Prisma.DiscountWhereInput =>
  search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};

/* -------------------------------------------------------------------------- */
/*                                 Discounts                                  */
/* -------------------------------------------------------------------------- */

export async function createDiscount(
  ctx: AuthedCtx,
  input: z.output<typeof createDiscountSchema>
) {
  await isAdminOrShopOwner(sessionUser(ctx), input.shopId);

  if (input.discountType === "BUY_X_GET_Y") {
    if (!input.buyQuantity || !input.getQuantity) {
      throw badRequest("BOGO discounts require buyQuantity and getQuantity");
    }
    if (input.discountScope !== "PRODUCT" || !input.appliedToProductId) {
      throw badRequest("BOGO discounts must target a specific product");
    }
  }

  return ctx.db.discount.create({
    data: {
      ...input,
      startDate: input.startDate ?? new Date(),
      isActive: input.isActive ?? true,
      allowStacking: input.allowStacking ?? false,
      priority: input.priority ?? 1,
      autoApply: input.autoApply ?? false,
    },
  });
}

export async function listDiscounts(
  ctx: AuthedCtx,
  input: z.output<typeof listDiscountsQuery>
) {
  const where: Prisma.DiscountWhereInput = {
    ...(input.shopId && { shopId: input.shopId }),
    ...(input.discountType && { discountType: input.discountType }),
    ...(input.discountScope && { discountScope: input.discountScope }),
    ...(input.isActive !== undefined && { isActive: input.isActive }),
    ...textSearch(input.search),
  };

  return paginateDiscounts(ctx, where, input.page, input.pageSize, {
    shop: { select: { id: true, name: true } },
    ...discountListInclude,
  });
}

export async function listSellerDiscounts(
  ctx: AuthedCtx,
  input: z.output<typeof listSellerDiscountsQuery>
) {
  const shop = await ctx.db.shop.findFirst({
    where: { ownerId: ctx.session.user.id },
    select: { id: true },
  });
  if (!shop) throw notFound("You don't own any shop");

  const where: Prisma.DiscountWhereInput = {
    shopId: shop.id,
    ...(input.isActive !== undefined && { isActive: input.isActive }),
    ...(input.discountType && { discountType: input.discountType }),
    ...(input.discountScope && { discountScope: input.discountScope }),
    ...textSearch(input.search),
  };

  return paginateDiscounts(
    ctx,
    where,
    input.page,
    input.pageSize,
    discountListInclude
  );
}

export async function getDiscount(ctx: AuthedCtx, id: string) {
  const discount = await ctx.db.discount.findUnique({
    where: { id },
    include: {
      ProductVariationDiscounts: { include: { variation: true } },
      categoryDiscounts: { include: { category: true } },
      shop: true,
    },
  });
  if (!discount) throw notFound("Discount not found");

  await isAdminOrShopOwner(sessionUser(ctx), discount.shopId!);
  return discount;
}

export async function toggleDiscount(
  ctx: AuthedCtx,
  input: z.output<typeof toggleDiscountSchema>
) {
  await isAdminOrShopOwner(sessionUser(ctx), input.shopId);

  const discount = await ctx.db.discount.findUnique({
    where: { id: input.id },
  });
  if (!discount) throw notFound("Discount not found");

  return ctx.db.discount.update({
    where: { id: input.id },
    data: { isActive: !discount.isActive },
  });
}

export async function updateDiscount(
  ctx: AuthedCtx,
  input: z.output<typeof updateDiscountSchema>
) {
  await findOwnedDiscount(ctx, input.id);

  return ctx.db.discount.update({
    where: { id: input.id },
    data: {
      name: input.name,
      description: input.description,
      value: input.value,
      minPurchase: input.minPurchase,
      minItems: input.minItems,
      usageLimit: input.usageLimit,
      endDate: input.endDate,
      isActive: input.isActive,
      allowStacking: input.allowStacking,
      priority: input.priority,
      autoApply: input.autoApply,
    },
  });
}

export async function deleteDiscount(ctx: AuthedCtx, id: string) {
  await findOwnedDiscount(ctx, id);
  return ctx.db.discount.delete({ where: { id } });
}

/* -------------------------------------------------------------------------- */
/*                            Variation discounts                             */
/* -------------------------------------------------------------------------- */

export async function addVariationDiscounts(
  ctx: AuthedCtx,
  input: z.output<typeof addVariationDiscountsSchema>
) {
  const discount = await findOwnedDiscount(ctx, input.id);

  if (discount.discountScope !== "PRODUCT") {
    throw badRequest("Cannot add variations to a non-PRODUCT scope discount");
  }

  await ctx.db.$transaction(async (tx) => {
    await tx.productVariationDiscount.createMany({
      data: input.variationIds.map((variationId) => ({
        discountId: input.id,
        variationId,
      })),
      skipDuplicates: true,
    });

    if (discount.isActive) {
      await updateVariationPrices(tx, input.id);
    }
  });

  return { success: true };
}

export async function removeVariationDiscounts(
  ctx: AuthedCtx,
  input: z.output<typeof removeVariationDiscountsSchema>
) {
  await findOwnedDiscount(ctx, input.id);

  await ctx.db.$transaction(async (tx) => {
    await tx.productVariationDiscount.deleteMany({
      where: { discountId: input.id, variationId: { in: input.variationIds } },
    });

    // Reset prices for variations that have no other active discount
    const activeDiscounts = await tx.productVariationDiscount.findMany({
      where: {
        variationId: { in: input.variationIds },
        discount: {
          isActive: true,
          startDate: { lte: new Date() },
          OR: [{ endDate: null }, { endDate: { gte: new Date() } }],
        },
      },
      select: { variationId: true },
    });

    const activeVariationIds = activeDiscounts.map((d) => d.variationId);
    const variationsToReset = input.variationIds.filter(
      (id) => !activeVariationIds.includes(id)
    );

    if (variationsToReset.length === 0) return;

    const variations = await tx.productVariation.findMany({
      where: { id: { in: variationsToReset } },
      select: { id: true, price: true },
    });
    const variationPriceMap = Object.fromEntries(
      variations.map((v) => [v.id, v.price])
    );

    await tx.productVariation.updateMany({
      where: { id: { in: variationsToReset }, discountPrice: { not: null } },
      data: { discountPrice: null },
    });

    for (const variationId of variationsToReset) {
      const regularPrice = variationPriceMap[variationId]!;

      const cartItems = await tx.cartItem.findMany({
        where: {
          productVariationId: variationId,
          totalDiscountPrice: { not: null },
        },
      });

      for (const item of cartItems) {
        await tx.cartItem.update({
          where: { id: item.id },
          data: {
            totalDiscountPrice: null,
            totalPrice: regularPrice * item.quantity,
          },
        });
      }
    }
  });

  return { success: true };
}

export async function listSellerVariationDiscounts(ctx: AuthedCtx) {
  const shop = await ctx.db.shop.findFirst({
    where: { ownerId: ctx.session.user.id },
    select: { id: true },
  });
  if (!shop) throw forbidden("You don't own a shop");

  const discountVariations = await ctx.db.productVariationDiscount.findMany({
    where: { discount: { shopId: shop.id, isActive: true } },
    include: {
      discount: true,
      variation: {
        include: {
          product: { select: { id: true, name: true, image: true } },
        },
      },
    },
    orderBy: { discount: { priority: "desc" } },
  });

  return discountVariations.map((dv) => ({
    relationId: dv.id,
    discount: {
      id: dv.discount.id,
      name: dv.discount.name,
      type: dv.discount.discountType,
      value: dv.discount.value,
      maxValue: dv.discount.maxDiscountValue,
      validUntil: dv.discount.endDate,
    },
    variation: {
      id: dv.variation.id,
      modelNumber: dv.variation.modelNumber,
      price: dv.variation.price,
      discountedPrice: dv.variation.discountPrice,
      stock: dv.variation.stock,
      image:
        dv.variation.image[0] ||
        dv.variation.product.image[0] ||
        "/placeholder.jpg",
      productName: dv.variation.product.name,
      productId: dv.variation.product.id,
    },
  }));
}

/* -------------------------------------------------------------------------- */
/*                            Category discounts                              */
/* -------------------------------------------------------------------------- */

export async function addDiscountCategories(
  ctx: AuthedCtx,
  input: z.output<typeof discountCategoriesSchema>
) {
  const discount = await findOwnedDiscount(ctx, input.id);

  if (discount.discountScope !== "CATEGORY") {
    throw badRequest("Cannot add categories to a non-CATEGORY scope discount");
  }

  await ctx.db.categoryDiscount.createMany({
    data: input.categoryIds.map((categoryId) => ({
      discountId: input.id,
      categoryId,
    })),
    skipDuplicates: true,
  });

  return { success: true };
}

export async function removeDiscountCategories(
  ctx: AuthedCtx,
  input: z.output<typeof discountCategoriesSchema>
) {
  await findOwnedDiscount(ctx, input.id);

  await ctx.db.categoryDiscount.deleteMany({
    where: { discountId: input.id, categoryId: { in: input.categoryIds } },
  });

  return { success: true };
}

/* -------------------------------------------------------------------------- */
/*                               Cart discounts                               */
/* -------------------------------------------------------------------------- */

export async function applyDiscountToCart(
  ctx: AuthedCtx,
  input: z.output<typeof cartDiscountSchema>
) {
  const discount = await findOwnedDiscount(ctx, input.discountId);

  if (discount.discountScope !== "CART") {
    throw badRequest("Cannot apply non-CART scope discount to cart");
  }

  await ctx.db.cartDiscount.create({
    data: { discountId: input.discountId, cartId: input.cartId },
  });

  return { success: true };
}

export async function removeDiscountFromCart(
  ctx: AuthedCtx,
  input: z.output<typeof cartDiscountSchema>
) {
  await ctx.db.cartDiscount.delete({
    where: {
      discountId_cartId: {
        discountId: input.discountId,
        cartId: input.cartId,
      },
    },
  });

  return { success: true };
}
