import { z } from "zod";

import { badRequest, notFound, type AuthedCtx } from "@/server/api/http";

/** Line totals are computed on the server from current prices. */
export const addCartItemSchema = z.object({
  productId: z.string(),
  productVariationId: z.string(),
  quantity: z.number().int().positive(),
});

/**
 * `totalPrice` is the line at full price; `totalDiscountPrice` is the line at
 * the discounted price (null when the variation has no discount).
 */
const lineTotals = (
  quantity: number,
  { price, discountPrice }: { price: number; discountPrice: number | null }
) => ({
  totalPrice: quantity * price,
  totalDiscountPrice: discountPrice != null ? quantity * discountPrice : null,
});

export const updateCartItemSchema = z.object({
  id: z.string(),
  quantity: z.number().int().positive(),
});

const cartInclude = {
  items: { include: { product: true, productVariation: true } },
} as const;

const findCartOrThrow = async (ctx: AuthedCtx) => {
  const cart = await ctx.db.cart.findUnique({
    where: { userId: ctx.session.user.id as string },
  });
  if (!cart) throw notFound("Cart not found");
  return cart;
};

export async function getCart(ctx: AuthedCtx) {
  const userId = ctx.session.user.id as string;

  const cart = await ctx.db.cart.findUnique({
    where: { userId },
    include: cartInclude,
  });

  return cart ?? ctx.db.cart.create({ data: { userId }, include: cartInclude });
}

export async function addCartItem(
  ctx: AuthedCtx,
  input: z.output<typeof addCartItemSchema>
) {
  const userId = ctx.session.user.id as string;

  const cart =
    (await ctx.db.cart.findUnique({ where: { userId } })) ??
    (await ctx.db.cart.create({ data: { userId } }));

  const existingItem = await ctx.db.cartItem.findUnique({
    where: {
      cartId_productVariationId: {
        cartId: cart.id,
        productVariationId: input.productVariationId,
      },
    },
    select: {
      id: true,
      quantity: true,
      productVariation: { select: { price: true, discountPrice: true } },
    },
  });

  if (existingItem) {
    const quantity = existingItem.quantity + input.quantity;
    return ctx.db.cartItem.update({
      where: { id: existingItem.id },
      data: { quantity, ...lineTotals(quantity, existingItem.productVariation) },
    });
  }

  const variation = await ctx.db.productVariation.findFirst({
    where: { id: input.productVariationId, productId: input.productId },
    select: { price: true, discountPrice: true },
  });
  if (!variation) throw notFound("Product variation not found");

  return ctx.db.cartItem.create({
    data: {
      cartId: cart.id,
      productId: input.productId,
      productVariationId: input.productVariationId,
      quantity: input.quantity,
      ...lineTotals(input.quantity, variation),
    },
  });
}

export async function updateCartItem(
  ctx: AuthedCtx,
  input: z.output<typeof updateCartItemSchema>
) {
  const cart = await findCartOrThrow(ctx);

  const cartItem = await ctx.db.cartItem.findFirst({
    where: { id: input.id, cartId: cart.id },
    select: {
      id: true,
      quantity: true,
      productVariation: { select: { price: true, discountPrice: true } },
    },
  });
  if (!cartItem) throw notFound("Item not found in cart");

  return ctx.db.cartItem.update({
    where: { id: input.id },
    data: {
      quantity: input.quantity,
      ...lineTotals(input.quantity, cartItem.productVariation),
    },
  });
}

export async function removeCartItem(ctx: AuthedCtx, id: string) {
  const cart = await findCartOrThrow(ctx);

  const cartItem = await ctx.db.cartItem.findFirst({
    where: { id, cartId: cart.id },
  });
  if (!cartItem) throw notFound("Item not found in cart");

  return ctx.db.cartItem.delete({ where: { id } });
}

export async function clearCart(ctx: AuthedCtx) {
  const cart = await findCartOrThrow(ctx);

  await ctx.db.cartItem.deleteMany({ where: { cartId: cart.id } });

  return ctx.db.cart.findUnique({
    where: { id: cart.id },
    include: { items: true },
  });
}

/* -------------------------------------------------------------------------- */
/*                                  Wishlist                                  */
/* -------------------------------------------------------------------------- */

export const toggleWishlistSchema = z.object({
  productId: z.string(),
  variationId: z.string().optional(),
});

export const moveToCartSchema = z.object({
  productId: z.string(),
  variationId: z.string().optional(),
  quantity: z.number().min(1).default(1),
});

const variationAttributes = {
  tShirtAttributes: true,
  pantAttributes: true,
  shirtAttributes: true,
  jacketAttributes: true,
  hoodieAttributes: true,
  undergarmentAttributes: true,
  shoeAttributes: true,
  genericAttributes: true,
} as const;

export async function toggleWishlistItem(
  ctx: AuthedCtx,
  input: z.output<typeof toggleWishlistSchema>
) {
  const userId = ctx.session.user.id as string;
  const { productId, variationId } = input;

  const existingItem = await ctx.db.wishlistItem.findFirst({
    where: {
      wishlist: { userId },
      productId,
      productVariationId: variationId || null,
    },
  });

  if (existingItem) {
    await ctx.db.wishlistItem.delete({ where: { id: existingItem.id } });
    return { action: "removed" as const };
  }

  await ctx.db.wishlist.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

  await ctx.db.wishlistItem.create({
    data: {
      wishlist: { connect: { userId } },
      product: { connect: { id: productId } },
      ...(variationId && {
        productVariation: { connect: { id: variationId } },
      }),
    },
  });
  return { action: "added" as const };
}

export async function getWishlist(ctx: AuthedCtx) {
  return ctx.db.wishlist.findUnique({
    where: { userId: ctx.session.user.id },
    include: {
      items: {
        include: {
          product: {
            include: { productVariations: { include: variationAttributes } },
          },
          productVariation: { include: variationAttributes },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function deleteWishlist(ctx: AuthedCtx) {
  await ctx.db.wishlist.delete({
    where: { userId: ctx.session.user.id as string },
  });
  return { success: true };
}

export async function moveWishlistItemToCart(
  ctx: AuthedCtx,
  input: z.output<typeof moveToCartSchema>
) {
  const userId = ctx.session.user.id as string;

  const product = await ctx.db.product.findUnique({
    where: { id: input.productId },
    include: {
      productVariations: {
        where: input.variationId ? { id: input.variationId } : undefined,
        take: 1,
      },
    },
  });
  if (!product) throw notFound("Product not found");

  const price = product.productVariations[0]?.price;
  if (price === undefined) throw badRequest("Could not determine price");

  const cart = await ctx.db.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

  await ctx.db.cartItem.upsert({
    where: {
      cartId_productVariationId: {
        cartId: cart.id,
        productVariationId: input.variationId || "",
      },
    },
    create: {
      cartId: cart.id,
      productId: input.productId,
      productVariationId: input.variationId || "",
      quantity: input.quantity,
      totalPrice: price * input.quantity,
    },
    update: {
      quantity: { increment: input.quantity },
      totalPrice: { increment: price * input.quantity },
    },
  });

  await ctx.db.wishlistItem.deleteMany({
    where: {
      wishlist: { userId },
      productId: input.productId,
      productVariationId: input.variationId || null,
    },
  });

  return { success: true };
}
