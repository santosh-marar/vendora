import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * eSewa ePay v2 integration.
 * Docs: https://developer.esewa.com.np/pages/Epay
 *
 * Flow:
 *  1. `buildPaymentForm` returns the fields the browser POSTs to eSewa.
 *  2. eSewa redirects to `success_url?data=<base64 json>` (or `failure_url`).
 *  3. `decodeCallback` verifies the response signature, then
 *     `checkTransactionStatus` confirms the payment with eSewa's server.
 */

/** Public UAT credentials published in the eSewa developer docs. */
const UAT_PRODUCT_CODE = "EPAYTEST";
const UAT_SECRET_KEY = "8gBm/:&EnhH.1/q";

const URLS = {
  test: {
    form: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    status: "https://rc.esewa.com.np/api/epay/transaction/status/",
  },
  production: {
    form: "https://epay.esewa.com.np/api/epay/main/v2/form",
    status: "https://esewa.com.np/api/epay/transaction/status/",
  },
} as const;

export function getEsewaConfig() {
  const mode = process.env.ESEWA_ENV === "production" ? "production" : "test";
  const productCode = process.env.ESEWA_PRODUCT_CODE ?? UAT_PRODUCT_CODE;
  const secretKey = process.env.ESEWA_SECRET_KEY ?? UAT_SECRET_KEY;

  if (
    mode === "production" &&
    (!process.env.ESEWA_PRODUCT_CODE || !process.env.ESEWA_SECRET_KEY)
  ) {
    throw new Error(
      "ESEWA_PRODUCT_CODE and ESEWA_SECRET_KEY must be set when ESEWA_ENV=production"
    );
  }

  return { mode, productCode, secretKey, ...URLS[mode] };
}

/** HMAC-SHA256 (base64) over `name=value` pairs joined by commas, in `signed_field_names` order. */
export function signFields(
  fields: Record<string, string>,
  signedFieldNames: string,
  secretKey: string
) {
  const message = signedFieldNames
    .split(",")
    .map((name) => `${name}=${fields[name] ?? ""}`)
    .join(",");
  return createHmac("sha256", secretKey).update(message).digest("base64");
}

/** eSewa amounts are plain decimal strings (no thousands separators). */
export const formatAmount = (amount: number) =>
  Number.isInteger(amount) ? String(amount) : amount.toFixed(2);

/** Parses amounts eSewa sends back, e.g. "1,000.0". */
export const parseAmount = (amount: string | number) =>
  typeof amount === "number" ? amount : Number(amount.replace(/,/g, ""));

/** `transaction_uuid` must be alphanumeric/hyphen and unique per attempt. */
export const buildTransactionUuid = (paymentId: string) =>
  `${paymentId}-${Date.now().toString(36)}`;

export const paymentIdFromUuid = (uuid: string) => uuid.split("-")[0] ?? "";

export function buildPaymentForm(opts: {
  transactionUuid: string;
  amount: number;
  successUrl: string;
  failureUrl: string;
}) {
  const config = getEsewaConfig();
  const total = formatAmount(opts.amount);

  const fields: Record<string, string> = {
    amount: total,
    tax_amount: "0",
    product_service_charge: "0",
    product_delivery_charge: "0",
    total_amount: total,
    transaction_uuid: opts.transactionUuid,
    product_code: config.productCode,
    success_url: opts.successUrl,
    failure_url: opts.failureUrl,
    signed_field_names: "total_amount,transaction_uuid,product_code",
  };
  fields.signature = signFields(
    fields,
    fields.signed_field_names!,
    config.secretKey
  );

  return { url: config.form, fields };
}

export type EsewaCallback = {
  transaction_code: string;
  status: string;
  total_amount: string;
  transaction_uuid: string;
  product_code: string;
  signed_field_names: string;
  signature: string;
};

/** Decodes the `data` query param from the success redirect and verifies its signature. */
export function decodeCallback(data: string): EsewaCallback {
  const config = getEsewaConfig();

  let payload: EsewaCallback;
  try {
    payload = JSON.parse(Buffer.from(data, "base64").toString("utf8"));
  } catch {
    throw new Error("Malformed eSewa response");
  }

  if (!payload?.signature || !payload.signed_field_names) {
    throw new Error("Unsigned eSewa response");
  }

  const expected = signFields(
    payload as unknown as Record<string, string>,
    payload.signed_field_names,
    config.secretKey
  );
  const a = Buffer.from(expected);
  const b = Buffer.from(payload.signature);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new Error("Invalid eSewa signature");
  }

  if (payload.product_code !== config.productCode) {
    throw new Error("eSewa product code mismatch");
  }

  return payload;
}

export type EsewaStatus =
  | "COMPLETE"
  | "PENDING"
  | "FULL_REFUND"
  | "PARTIAL_REFUND"
  | "AMBIGUOUS"
  | "NOT_FOUND"
  | "CANCELED";

/** Server-to-server confirmation; never trust the redirect alone. */
export async function checkTransactionStatus(opts: {
  transactionUuid: string;
  amount: number;
}): Promise<{ status: EsewaStatus; refId: string | null }> {
  const config = getEsewaConfig();
  const url = new URL(config.status);
  url.searchParams.set("product_code", config.productCode);
  url.searchParams.set("total_amount", formatAmount(opts.amount));
  url.searchParams.set("transaction_uuid", opts.transactionUuid);

  const res = await fetch(url, { cache: "no-store" });
  const body = (await res.json().catch(() => null)) as {
    status?: EsewaStatus;
    ref_id?: string | null;
    error_message?: string;
  } | null;

  if (!res.ok || !body?.status) {
    throw new Error(
      body?.error_message ?? `eSewa status check failed (${res.status})`
    );
  }

  return { status: body.status, refId: body.ref_id ?? null };
}
