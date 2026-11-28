"use client";

import { useMutation } from "@tanstack/react-query";

import { api, type ApiError } from "@/lib/api-client";
import type { initiateEsewaPayment } from "@/server/services/payment";

import type { Data } from "./utils";

type EsewaForm = Data<typeof initiateEsewaPayment>;

/** Navigates the browser to eSewa by POSTing the signed form fields. */
export function submitEsewaForm({ url, fields }: EsewaForm) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url;
  form.style.display = "none";

  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}

/**
 * `POST /api/payments/esewa/initiate`, then redirects to eSewa.
 * The page unloads on success, so there is no "settled" state to show.
 */
export function usePayWithEsewa() {
  return useMutation<EsewaForm, ApiError, { orderId: string }>({
    mutationFn: (body) => api.post(`/payments/esewa/initiate`, body),
    onSuccess: submitEsewaForm,
  });
}
