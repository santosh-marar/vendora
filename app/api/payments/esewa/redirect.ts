import { NextResponse, type NextRequest } from "next/server";

/** Sends the shopper back to their order page with the payment outcome. */
export function redirectToOrder(
  req: NextRequest,
  orderId: string | null,
  outcome: "paid" | "failed" | "pending" | "error"
) {
  const path = orderId ? `/user/order/${orderId}` : "/user/order";
  const url = new URL(path, req.nextUrl.origin);
  url.searchParams.set("payment", outcome);
  return NextResponse.redirect(url, 303);
}
