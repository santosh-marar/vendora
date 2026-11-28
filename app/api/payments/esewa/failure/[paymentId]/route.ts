import type { NextRequest } from "next/server";

import { db } from "@/server/db";
import { handleEsewaFailure } from "@/server/services/payment";

import { redirectToOrder } from "../../redirect";

/** eSewa redirects here when the payment fails or the shopper cancels. */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ paymentId: string }> }
) {
  const { paymentId } = await params;
  try {
    const { orderId, outcome } = await handleEsewaFailure({ db, session: null }, paymentId);
    return redirectToOrder(req, orderId, outcome);
  } catch (error) {
    console.error("❌ eSewa failure callback failed:", error);
    return redirectToOrder(req, null, "error");
  }
}
