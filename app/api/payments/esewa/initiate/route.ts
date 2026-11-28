import { endpoint } from "@/server/api/http";
import { initiateEsewaPayment, initiateEsewaSchema } from "@/server/services/payment";

/**
 * Body: `{ orderId }`. Returns `{ url, fields }` — the browser POSTs `fields`
 * as a form to `url` to open eSewa's payment page.
 */
export const POST = endpoint({
  access: "user",
  input: initiateEsewaSchema,
  handler: ({ ctx, input, req }) =>
    initiateEsewaPayment(ctx, input, req.nextUrl.origin),
});
