import { endpoint, idParam } from "@/server/api/http";
import { deletePayment, updatePayment, updatePaymentSchema } from "@/server/services/payment";

export const PATCH = endpoint({
  access: "admin",
  input: updatePaymentSchema,
  handler: ({ ctx, input }) => updatePayment(ctx, input),
});

export const DELETE = endpoint({
  access: "admin",
  input: idParam,
  handler: ({ ctx, input }) => deletePayment(ctx, input.id),
});
