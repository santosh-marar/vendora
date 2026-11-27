import type { NextRequest } from "next/server";

import { db } from "@/server/db";
import { handleEsewaSuccess } from "@/server/services/payment";

import { redirectToOrder } from "../redirect";

/** eSewa redirects here with `?data=<base64 signed payload>` after payment. */
export async function GET(req: NextRequest) {
  const data = req.nextUrl.searchParams.get("data");
  if (!data) return redirectToOrder(req, null, "error");

  try {
    const { orderId, outcome } = await handleEsewaSuccess({ db, session: null }, data);
    return redirectToOrder(req, orderId, outcome);
  } catch (error) {
    console.error("❌ eSewa success callback failed:", error);
    return redirectToOrder(req, null, "error");
  }
}
