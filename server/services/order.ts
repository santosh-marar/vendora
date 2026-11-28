import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { nanoid } from "nanoid";
import { z } from "zod";

import type { QueryInput } from "@/lib/api-client";

import { badRequest, notFound, q, type AuthedCtx } from "@/server/api/http";
import { notify, notifySellersOfOrder } from "@/server/services/notification";

const generateOrderNumber = () => `ORD-${nanoid(8)}`;

const paginationMeta = (total: number, page: number, pageSize: number) => ({
  total,
  page,
  pageSize,
  totalPages: Math.ceil(total / pageSize),
  hasNextPage: page * pageSize < total,
  hasPreviousPage: page > 1,
});

/* -------------------------------------------------------------------------- */
/*                                  Schemas                                   */
/* -------------------------------------------------------------------------- */

export const createOrderSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string(),
      productVariationId: z.string(),
      quantity: z.number().int().positive(),
    })
  ).min(1),
  shippingAddress: z.object({
    fullName: z.string(),
    phoneNumber1: z.string(),
    phoneNumber2: z.string().optional(),
    addressLine1: z.string(),
    addressLine2: z.string().optional(),
    country: z.string().default("Nepal"),
    state: z.string(),
    district: z.string(),
    city: z.string().optional(),
    village: z.string().optional(),
    street: z.string(),
    zipCode: z.string().optional(),
    addressType: z.enum(["HOME", "WORK", "OTHER"]).default("HOME"),
  }),
  paymentMethod: z.enum(["CASH_ON_DELIVERY", "ESEWA"]),
  notes: z.string().optional(),
});
/** Prices, shipping, tax and totals are computed on the server, never sent. */
export type CreateOrderInput = z.input<typeof createOrderSchema>;

export const updateOrderSchema = z.object({
  id: z.string(),
  status: z
    .enum([
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ])
    .optional(),
  shippingCost: z.number().optional(),
  tax: z.number().optional(),
  notes: z.string().optional(),
});

export const listOrdersQuery = z.object({
  page: q.int().positive().default(1),
  pageSize: q.int().positive().default(10),
  sortBy: z
    .enum(["orderNumber", "createdAt", "total", "status"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().optional(),
  filters: z
    .object({
      status: z.nativeEnum(OrderStatus).optional(),
      paymentStatus: z.nativeEnum(PaymentStatus).optional(),
      paymentMethod: z.nativeEnum(PaymentMethod).optional(),
      minTotal: q.number().optional(),
      maxTotal: q.number().optional(),
      dateFrom: q.date().optional(),
      dateTo: q.date().optional(),
      userId: z.string().optional(),
    })
    .optional(),
});
export type ListOrdersQuery = QueryInput<z.output<typeof listOrdersQuery>>;

export const listSellerOrdersQuery = z.object({
  page: q.int().min(1).default(1),
  pageSize: q.int().min(1).default(10),
  status: z.nativeEnum(OrderStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
});
export type ListSellerOrdersQuery = QueryInput<z.output<typeof listSellerOrdersQuery>>;

/* -------------------------------------------------------------------------- */
/*                                   Orders                                   */
/* -------------------------------------------------------------------------- */

/** Flat shipping and tax rates; both 0 today, change here to apply them everywhere. */
const SHIPPING_COST = 0;
const TAX_RATE = 0;

export async function createOrder(
  ctx: AuthedCtx,
  input: z.output<typeof createOrderSchema>
) {
  const userId = ctx.session.user.id as string;

  return ctx.db.$transaction(async (db) => {
    // Load every variation once: verifies it exists, checks stock and gives
    // the authoritative unit price (client-sent prices are never trusted).
    const variations = await db.productVariation.findMany({
      where: { id: { in: input.items.map((i) => i.productVariationId) } },
      select: {
        id: true,
        productId: true,
        price: true,
        discountPrice: true,
        stock: true,
        product: { select: { name: true } },
      },
    });
    const byId = new Map(variations.map((v) => [v.id, v]));

    const items = input.items.map((item) => {
      const variation = byId.get(item.productVariationId);
      if (!variation || variation.productId !== item.productId) {
        throw notFound(
          `Product variation with ID ${item.productVariationId} not found`
        );
      }
      if (variation.stock < item.quantity) {
        throw badRequest(
          `Not enough stock for product ${variation.product.name}. ` +
            `Requested: ${item.quantity}, Available: ${variation.stock}`
        );
      }
      // Same rule as the cart: an active discount price wins
      const unitPrice = variation.discountPrice ?? variation.price;
      return {
        productId: item.productId,
        productVariationId: item.productVariationId,
        quantity: item.quantity,
        price: unitPrice,
        totalPrice: unitPrice * item.quantity,
      };
    });

    const subTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const shippingCost = SHIPPING_COST;
    const tax = subTotal * TAX_RATE;
    const total = subTotal + shippingCost + tax;

    const order = await db.order.create({
      data: {
        userId,
        shippingAddress: input.shippingAddress,
        orderNumber: generateOrderNumber(),
        subTotal,
        shippingCost,
        tax,
        total,
        notes: input.notes,
      },
    });

    await db.orderItem.createMany({
      data: items.map((item) => ({ ...item, orderId: order.id })),
    });

    for (const item of items) {
      await db.productVariation.update({
        where: { id: item.productVariationId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    const payment = await db.payment.create({
      data: {
        orderId: order.id,
        method: input.paymentMethod,
        amount: total,
        status: "PENDING",
      },
    });

    await db.cartItem.deleteMany({ where: { cart: { userId } } });

    const cart = await db.cart.findFirst({ where: { userId } });
    if (cart) await db.cart.delete({ where: { id: cart.id } });

    await db.user.update({
      where: { id: userId },
      data: { totalOrders: { increment: 1 } },
    });

    const awaitingEsewa = input.paymentMethod === "ESEWA";
    await notify(db, {
      userId,
      type: "ORDER_PLACED",
      title: `Order ${order.orderNumber} placed`,
      message: awaitingEsewa
        ? `Complete your eSewa payment of रु. ${total} to confirm the order.`
        : `We received your order of रु. ${total}. Pay on delivery.`,
      link: `/user/order/${order.id}`,
    });
    await notifySellersOfOrder(db, order, (shopName) => ({
      type: "NEW_ORDER",
      title: `New order ${order.orderNumber}`,
      message: `${shopName} received a new order${awaitingEsewa ? " (awaiting eSewa payment)" : ""}.`,
      link: "/seller/order",
    }));

    return { ...order, payment };
  });
}

export async function listMyOrders(ctx: AuthedCtx) {
  const orders = await ctx.db.order.findMany({
    where: { userId: ctx.session.user.id },
    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      status: true,
      total: true,
      items: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    date: order.createdAt,
    totalItems: order.items.length,
    status: order.status,
    total: order.total,
  }));
}

export async function getMyOrder(ctx: AuthedCtx, id: string) {
  const order = await ctx.db.order.findUnique({
    where: { id, userId: ctx.session.user.id },
    include: {
      items: { include: { product: true } },
      payment: true,
    },
  });
  if (!order) throw notFound("Order not found");
  return order;
}

export async function updateOrder(
  ctx: AuthedCtx,
  input: z.output<typeof updateOrderSchema>
) {
  const { id, ...data } = input;

  return ctx.db.$transaction(async (db) => {
    const currentOrder = await db.order.findUnique({ where: { id } });
    if (!currentOrder) throw notFound("Order not found");

    const newShippingCost = data.shippingCost ?? currentOrder.shippingCost ?? 0;
    const newTax = data.tax ?? currentOrder.tax ?? 0;
    const total = currentOrder.subTotal + newShippingCost + newTax;

    const updated = await db.order.update({
      where: { id },
      data: { ...data, shippingCost: newShippingCost, tax: newTax, total },
    });

    if (data.status && data.status !== currentOrder.status) {
      await notify(db, {
        userId: currentOrder.userId,
        type: "ORDER_STATUS",
        title: `Order ${currentOrder.orderNumber} ${data.status.toLowerCase()}`,
        message: `Your order status changed from ${currentOrder.status.toLowerCase()} to ${data.status.toLowerCase()}.`,
        link: `/user/order/${currentOrder.id}`,
      });
    }

    return updated;
  });
}

/** Users may delete their own orders; admins may delete any order. */
export async function deleteOrder(ctx: AuthedCtx, id: string) {
  const isAdmin = ctx.session.user.role?.some((r: string) =>
    ["admin", "super_admin"].includes(r)
  );
  const order = await ctx.db.order.findUnique({
    where: { id },
    select: { userId: true },
  });
  if (!order || (!isAdmin && order.userId !== ctx.session.user.id)) {
    throw notFound("Order not found");
  }
  return ctx.db.order.delete({ where: { id } });
}

export async function getOrder(ctx: AuthedCtx, id: string) {
  const order = await ctx.db.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order) throw notFound("Order not found");
  return order;
}

export async function listOrders(
  ctx: AuthedCtx,
  input: z.output<typeof listOrdersQuery>
) {
  const { page, pageSize, sortBy, sortOrder, search, filters } = input;

  const conditions: Prisma.OrderWhereInput[] = [];

  if (search) {
    conditions.push({
      OR: [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } },
      ],
    });
  }
  if (filters?.status) conditions.push({ status: filters.status });
  if (filters?.paymentStatus) {
    conditions.push({ payment: { status: filters.paymentStatus } });
  }
  if (filters?.paymentMethod) {
    conditions.push({ payment: { method: filters.paymentMethod } });
  }
  if (filters?.minTotal !== undefined) {
    conditions.push({ total: { gte: filters.minTotal } });
  }
  if (filters?.maxTotal !== undefined) {
    conditions.push({ total: { lte: filters.maxTotal } });
  }
  if (filters?.dateFrom) {
    conditions.push({ createdAt: { gte: filters.dateFrom } });
  }
  if (filters?.dateTo) conditions.push({ createdAt: { lte: filters.dateTo } });
  if (filters?.userId) conditions.push({ userId: filters.userId });

  const where: Prisma.OrderWhereInput =
    conditions.length > 0 ? { AND: conditions } : {};

  const total = await ctx.db.order.count({ where });

  const orders = await ctx.db.order.findMany({
    where,
    include: {
      items: {
        include: {
          product: { select: { name: true, description: true, image: true } },
          productVariation: {
            select: { size: true, color: true, price: true, image: true },
          },
        },
      },
      payment: true,
      user: { select: { id: true, name: true, email: true } },
      _count: { select: { items: true } },
    },
    orderBy: { [sortBy]: sortOrder },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const [orderStats, paymentStats] = await Promise.all([
    ctx.db.order.groupBy({ by: ["status"], _count: true }),
    ctx.db.payment.groupBy({ by: ["status"], _count: true }),
  ]);

  const priceRange = await ctx.db.order.aggregate({
    _min: { total: true },
    _max: { total: true },
  });

  return {
    orders,
    metadata: paginationMeta(total, page, pageSize),
    filters: {
      orderStatuses: orderStats.map((stat) => ({
        status: stat.status,
        count: stat._count,
      })),
      paymentStatuses: paymentStats.map((stat) => ({
        status: stat.status,
        count: stat._count,
      })),
      priceRange: { min: priceRange._min.total, max: priceRange._max.total },
      paymentMethods: Object.values(PaymentMethod),
    },
  };
}

export async function listSellerOrders(
  ctx: AuthedCtx,
  input: z.output<typeof listSellerOrdersQuery>
) {
  const { page, pageSize, status, paymentStatus, paymentMethod } = input;
  const skip = (page - 1) * pageSize;

  const shop = await ctx.db.shop.findFirst({
    where: { ownerId: ctx.session.user.id },
    select: { id: true },
  });
  if (!shop) throw notFound("Seller does not own a shop");

  const paymentFilter =
    paymentStatus || paymentMethod
      ? {
          payment: {
            ...(paymentStatus && { status: paymentStatus }),
            ...(paymentMethod && { method: paymentMethod }),
          },
        }
      : {};

  const whereClause: Prisma.OrderItemWhereInput = {
    product: { shopId: shop.id },
    ...((status || paymentStatus || paymentMethod) && {
      order: { ...(status && { status }), ...paymentFilter },
    }),
  };

  const total = await ctx.db.orderItem.count({ where: whereClause });

  const orderStats = await ctx.db.order.groupBy({
    by: ["status"],
    where: { items: { some: { product: { shopId: shop.id } } } },
    _count: { _all: true },
  });

  const paymentStats = await ctx.db.payment.groupBy({
    by: ["status"],
    where: {
      order: { items: { some: { product: { shopId: shop.id } } } },
    },
    _count: { _all: true },
  });

  const priceRange = await ctx.db.orderItem.aggregate({
    where: whereClause,
    _min: { totalPrice: true },
    _max: { totalPrice: true },
  });

  const orders = await ctx.db.orderItem.findMany({
    where: whereClause,
    skip,
    take: pageSize,
    orderBy: { order: { createdAt: "desc" } },
    select: {
      id: true,
      quantity: true,
      totalPrice: true,
      order: {
        select: {
          createdAt: true,
          status: true,
          payment: { select: { id: true, status: true, method: true } },
        },
      },
      product: { select: { id: true, name: true, image: true, shopId: true } },
      productVariation: {
        select: { id: true, image: true, size: true, color: true, price: true },
      },
    },
  });

  return {
    orders,
    metadata: paginationMeta(total, page, pageSize),
    filters: {
      orderStatuses: orderStats.map((stat) => ({
        status: stat.status,
        count: stat._count._all,
      })),
      paymentStatuses: paymentStats.map((stat) => ({
        status: stat.status,
        count: stat._count._all,
      })),
      priceRange: {
        min: priceRange._min.totalPrice ?? 0,
        max: priceRange._max.totalPrice ?? 0,
      },
      paymentMethods: Object.values(PaymentMethod),
    },
  };
}

/* -------------------------------------------------------------------------- */
/*                                 Order items                                */
/* -------------------------------------------------------------------------- */

export const createOrderItemSchema = z.object({
  orderId: z.string(),
  productId: z.string(),
  productVariationId: z.string(),
  quantity: z.number().int().positive(),
  price: z.number().positive(),
});

export const updateOrderItemSchema = z.object({
  id: z.string(),
  quantity: z.number().int().positive().optional(),
  price: z.number().positive().optional(),
});

/** Recalculates an order's subtotal/total from its items. */
async function recalculateOrderTotals(
  db: Prisma.TransactionClient,
  orderId: string
) {
  const items = await db.orderItem.findMany({ where: { orderId } });
  const subTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);

  const existingOrder = await db.order.findUnique({
    where: { id: orderId },
    select: { shippingCost: true, tax: true },
  });
  if (!existingOrder) throw notFound("Order not found");

  await db.order.update({
    where: { id: orderId },
    data: {
      subTotal,
      total: subTotal + (existingOrder.shippingCost || 0) + (existingOrder.tax || 0),
    },
  });
}

export async function createOrderItem(
  ctx: AuthedCtx,
  input: z.output<typeof createOrderItemSchema>
) {
  return ctx.db.$transaction(async (db) => {
    const orderItem = await db.orderItem.create({
      data: { ...input, totalPrice: input.price * input.quantity },
    });
    await recalculateOrderTotals(db, input.orderId);
    return orderItem;
  });
}

export async function updateOrderItem(
  ctx: AuthedCtx,
  input: z.output<typeof updateOrderItemSchema>
) {
  return ctx.db.$transaction(async (db) => {
    const currentItem = await db.orderItem.findUnique({
      where: { id: input.id },
    });
    if (!currentItem) throw notFound("Order item not found");

    const quantity = input.quantity ?? currentItem.quantity;
    const price = input.price ?? currentItem.price;

    const updatedItem = await db.orderItem.update({
      where: { id: input.id },
      data: { quantity, price, totalPrice: quantity * price },
    });
    await recalculateOrderTotals(db, currentItem.orderId);
    return updatedItem;
  });
}

export async function deleteOrderItem(ctx: AuthedCtx, id: string) {
  return ctx.db.$transaction(async (db) => {
    const item = await db.orderItem.delete({ where: { id } });
    await recalculateOrderTotals(db, item.orderId);
    return item;
  });
}
