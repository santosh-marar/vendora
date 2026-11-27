import { z } from "zod";

import {
  buildPaymentForm,
  buildTransactionUuid,
  checkTransactionStatus,
  decodeCallback,
  parseAmount,
  paymentIdFromUuid,
} from "@/lib/esewa";
import {
  badRequest,
  conflict,
  notFound,
  type AuthedCtx,
  type Ctx,
} from "@/server/api/http";
import { notify, notifySellersOfOrder } from "@/server/services/notification";

export const createPaymentSchema = z.object({
  orderId: z.string(),
  method: z.enum(["CASH_ON_DELIVERY", "ESEWA", "KHALTI"]),
  status: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]),
  amount: z.number().positive(),
  transactionId: z.string().optional(),
});

export const updatePaymentSchema = z.object({
  id: z.string(),
  status: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]),
  transactionId: z.string().optional(),
});

export async function createPayment(
  ctx: AuthedCtx,
  input: z.output<typeof createPaymentSchema>
) {
  return ctx.db.$transaction(async (db) => {
    const existing = await db.payment.findUnique({
      where: { orderId: input.orderId },
    });
    if (existing) throw conflict("Payment already exists for this order");

    return db.payment.create({ data: { ...input, status: "PENDING" } });
  });
}

const PAYMENT_MESSAGES = {
  PAID: { type: "PAYMENT_SUCCESS", text: "was received" },
  FAILED: { type: "PAYMENT_FAILED", text: "failed" },
  REFUNDED: { type: "PAYMENT_SUCCESS", text: "was refunded" },
  PENDING: { type: "PAYMENT_FAILED", text: "is pending again" },
} as const;

/** Admin update of a payment's status. */
export async function updatePayment(
  ctx: AuthedCtx,
  input: z.output<typeof updatePaymentSchema>
) {
  return ctx.db.$transaction(async (db) => {
    const payment = await db.payment.findUnique({
      where: { id: input.id },
      include: { order: { select: { id: true, userId: true, orderNumber: true } } },
    });
    if (!payment) throw notFound("Payment record not found");

    const updated = await db.payment.update({
      where: { id: input.id },
      data: { status: input.status, transactionId: input.transactionId },
    });

    if (payment.status !== input.status) {
      const msg = PAYMENT_MESSAGES[input.status];
      await notify(db, {
        userId: payment.order.userId,
        type: msg.type,
        title: `Payment for ${payment.order.orderNumber} ${msg.text}`,
        message: `Your payment of रु. ${payment.amount} ${msg.text}.`,
        link: `/user/order/${payment.order.id}`,
      });
    }

    return updated;
  });
}

export async function getPaymentByOrder(ctx: AuthedCtx, orderId: string) {
  return ctx.db.payment.findUnique({ where: { orderId } });
}

export async function deletePayment(ctx: AuthedCtx, id: string) {
  return ctx.db.payment.delete({ where: { id } });
}

/* -------------------------------------------------------------------------- */
/*                                    eSewa                                   */
/* -------------------------------------------------------------------------- */

export const initiateEsewaSchema = z.object({ orderId: z.string() });

/**
 * Returns the signed form the browser must POST to eSewa for one of the
 * current user's unpaid eSewa orders. A new transaction UUID is used per
 * attempt, so a failed payment can be retried.
 */
export async function initiateEsewaPayment(
  ctx: AuthedCtx,
  input: z.output<typeof initiateEsewaSchema>,
  origin: string
) {
  const order = await ctx.db.order.findFirst({
    where: { id: input.orderId, userId: ctx.session.user.id },
    include: { payment: true },
  });
  if (!order?.payment) throw notFound("Order not found");

  const { payment } = order;
  if (payment.method !== "ESEWA") {
    throw badRequest("This order is not paid with eSewa");
  }
  if (payment.status === "PAID") throw conflict("This order is already paid");
  if (order.status === "CANCELLED") {
    throw badRequest("Cancelled orders can't be paid");
  }

  return buildPaymentForm({
    transactionUuid: buildTransactionUuid(payment.id),
    amount: order.total,
    successUrl: `${origin}/api/payments/esewa/success`,
    failureUrl: `${origin}/api/payments/esewa/failure/${payment.id}`,
  });
}

type EsewaResult = { orderId: string | null; outcome: "paid" | "failed" | "pending" };

/**
 * Handles eSewa's redirect to `success_url`. The signed payload is verified,
 * then the payment is confirmed with eSewa's status API before the order is
 * marked paid. Safe to call more than once for the same payment.
 */
export async function handleEsewaSuccess(ctx: Ctx, data: string): Promise<EsewaResult> {
  const payload = decodeCallback(data);
  const paymentId = paymentIdFromUuid(payload.transaction_uuid);

  const payment = await ctx.db.payment.findUnique({
    where: { id: paymentId },
    include: { order: true },
  });
  if (!payment || payment.method !== "ESEWA") {
    throw notFound("Payment not found");
  }
  if (payment.status === "PAID") {
    return { orderId: payment.orderId, outcome: "paid" };
  }

  // The amount eSewa charged must equal what we asked for.
  if (Math.abs(parseAmount(payload.total_amount) - payment.order.total) > 0.01) {
    await markEsewaFailed(ctx, payment.id, "the paid amount did not match the order total");
    return { orderId: payment.orderId, outcome: "failed" };
  }

  const { status, refId } = await checkTransactionStatus({
    transactionUuid: payload.transaction_uuid,
    amount: payment.order.total,
  });

  if (status === "PENDING" || status === "AMBIGUOUS") {
    return { orderId: payment.orderId, outcome: "pending" };
  }
  if (status !== "COMPLETE") {
    await markEsewaFailed(ctx, payment.id, `eSewa reported ${status.toLowerCase()}`);
    return { orderId: payment.orderId, outcome: "failed" };
  }

  await ctx.db.$transaction(async (db) => {
    // Conditional update makes concurrent callbacks idempotent
    const { count } = await db.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: {
        status: "PAID",
        transactionId: refId ?? payload.transaction_code,
      },
    });
    if (count === 0) return;

    if (payment.order.status === "PENDING") {
      await db.order.update({
        where: { id: payment.orderId },
        data: { status: "CONFIRMED" },
      });
    }

    await notify(db, {
      userId: payment.order.userId,
      type: "PAYMENT_SUCCESS",
      title: `Payment received for ${payment.order.orderNumber}`,
      message: `Your eSewa payment of रु. ${payment.order.total} was successful. Your order is confirmed.`,
      link: `/user/order/${payment.orderId}`,
    });
    await notifySellersOfOrder(db, payment.order, (shopName) => ({
      type: "PAYMENT_SUCCESS",
      title: `Order ${payment.order.orderNumber} paid`,
      message: `The eSewa payment for ${shopName}'s order was received. You can start processing it.`,
      link: "/seller/order",
    }));
  });

  return { orderId: payment.orderId, outcome: "paid" };
}

/** Handles eSewa's redirect to `failure_url` (payment failed or was cancelled). */
export async function handleEsewaFailure(ctx: Ctx, paymentId: string): Promise<EsewaResult> {
  const payment = await ctx.db.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.method !== "ESEWA") {
    return { orderId: null, outcome: "failed" };
  }
  if (payment.status === "PAID") {
    return { orderId: payment.orderId, outcome: "paid" };
  }

  await markEsewaFailed(ctx, payment.id, "it was cancelled or could not be completed");
  return { orderId: payment.orderId, outcome: "failed" };
}

async function markEsewaFailed(ctx: Ctx, paymentId: string, reason: string) {
  await ctx.db.$transaction(async (db) => {
    const payment = await db.payment.findUnique({
      where: { id: paymentId },
      include: { order: { select: { id: true, userId: true, orderNumber: true } } },
    });
    if (!payment || payment.status === "PAID") return;

    await db.payment.update({
      where: { id: paymentId },
      data: { status: "FAILED" },
    });

    await notify(db, {
      userId: payment.order.userId,
      type: "PAYMENT_FAILED",
      title: `Payment failed for ${payment.order.orderNumber}`,
      message: `Your eSewa payment failed because ${reason}. You can try again from the order page.`,
      link: `/user/order/${payment.order.id}`,
    });
  });
}
