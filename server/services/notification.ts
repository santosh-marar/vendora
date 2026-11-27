import type { NotificationType, Prisma } from "@prisma/client";
import { z } from "zod";

import { notFound, q, type AuthedCtx } from "@/server/api/http";
import type { db as Db } from "@/server/db";

/** Prisma client or an interactive-transaction client. */
type DbClient = typeof Db | Prisma.TransactionClient;

export type NewNotification = {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
};

/**
 * Creates notifications. Pass the transaction client when called inside a
 * transaction so the notification is rolled back with the change it describes.
 */
export async function notify(
  db: DbClient,
  notifications: NewNotification | NewNotification[]
) {
  const data = Array.isArray(notifications) ? notifications : [notifications];
  if (data.length === 0) return;
  await db.notification.createMany({ data });
}

/** Notifies the owners of every shop that sold an item in the order. */
export async function notifySellersOfOrder(
  db: DbClient,
  order: { id: string; orderNumber: string },
  build: (shopName: string) => Omit<NewNotification, "userId">
) {
  const shops = await db.shop.findMany({
    where: { product: { some: { orderItems: { some: { orderId: order.id } } } } },
    select: { ownerId: true, name: true },
  });

  await notify(
    db,
    shops.map((shop) => ({ userId: shop.ownerId, ...build(shop.name) }))
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Endpoints                                 */
/* -------------------------------------------------------------------------- */

export const listNotificationsQuery = z.object({
  limit: q.int().min(1).max(100).default(20),
  unreadOnly: q.bool().optional(),
});

export const updateNotificationSchema = z.object({
  id: z.string(),
  read: z.boolean(),
});

export async function listMyNotifications(
  ctx: AuthedCtx,
  input: z.output<typeof listNotificationsQuery>
) {
  const userId = ctx.session.user.id as string;

  const [items, unreadCount] = await Promise.all([
    ctx.db.notification.findMany({
      where: { userId, ...(input.unreadOnly && { read: false }) },
      orderBy: { createdAt: "desc" },
      take: input.limit,
    }),
    ctx.db.notification.count({ where: { userId, read: false } }),
  ]);

  return { items, unreadCount };
}

export async function updateMyNotification(
  ctx: AuthedCtx,
  input: z.output<typeof updateNotificationSchema>
) {
  const { count } = await ctx.db.notification.updateMany({
    where: { id: input.id, userId: ctx.session.user.id },
    data: { read: input.read },
  });
  if (count === 0) throw notFound("Notification not found");
  return { success: true };
}

export async function markAllMyNotificationsRead(ctx: AuthedCtx) {
  const { count } = await ctx.db.notification.updateMany({
    where: { userId: ctx.session.user.id, read: false },
    data: { read: true },
  });
  return { updated: count };
}

export async function deleteMyNotification(ctx: AuthedCtx, id: string) {
  const { count } = await ctx.db.notification.deleteMany({
    where: { id, userId: ctx.session.user.id },
  });
  if (count === 0) throw notFound("Notification not found");
  return { success: true };
}
