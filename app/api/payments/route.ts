import { z } from "zod";

import { endpoint } from "@/server/api/http";
import { createPayment, createPaymentSchema, getPaymentByOrder } from "@/server/services/payment";

/** `GET /api/payments?orderId=...` */
export const GET = endpoint({
  access: "admin",
  input: z.object({ orderId: z.string() }),
  handler: ({ ctx, input }) => getPaymentByOrder(ctx, input.orderId),
});

export const POST = endpoint({
  access: "admin",
  input: createPaymentSchema,
  status: 201,
  handler: ({ ctx, input }) => createPayment(ctx, input),
});
