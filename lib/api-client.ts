import { reviveDates } from "@/lib/json-dates";

/**
 * Client-side shape of a GET endpoint's query: every field optional (the
 * server fills in defaults), using the parsed types rather than raw strings.
 */
export type QueryInput<T> = {
  [K in keyof T]?: NonNullable<T[K]> extends Date
    ? Date
    : NonNullable<T[K]> extends readonly unknown[]
      ? T[K]
      : NonNullable<T[K]> extends object
        ? QueryInput<NonNullable<T[K]>>
        : T[K];
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type QueryValue = string | number | boolean | Date | null | undefined;
export type QueryParams = {
  [key: string]: QueryValue | QueryValue[] | QueryParams;
};

/**
 * Serializes a (possibly nested) object into URLSearchParams:
 * arrays become repeated keys and nested objects use dotted keys
 * (`{ filters: { sizes: ["M", "L"] } }` -> `filters.sizes=M&filters.sizes=L`).
 */
function appendQuery(search: URLSearchParams, params: QueryParams, prefix = "") {
  for (const [key, value] of Object.entries(params)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (value === undefined || value === null || value === "") continue;

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item === undefined || item === null || item === "") return;
        search.append(name, item instanceof Date ? item.toISOString() : String(item));
      });
    } else if (value instanceof Date) {
      search.append(name, value.toISOString());
    } else if (typeof value === "object") {
      appendQuery(search, value, name);
    } else {
      search.append(name, String(value));
    }
  }
}

function getBaseUrl() {
  if (typeof window !== "undefined") return window.location.origin;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

type RequestOptions = {
  query?: object;
  body?: unknown;
  signal?: AbortSignal;
};

export async function apiRequest<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  { query, body, signal }: RequestOptions = {}
): Promise<T> {
  const url = new URL(`/api${path}`, getBaseUrl());
  if (query) appendQuery(url.searchParams, query as QueryParams);

  const res = await fetch(url, {
    method,
    signal,
    credentials: "same-origin",
    headers: body !== undefined ? { "Content-Type": "application/json" } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text, reviveDates);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message =
      (data as { error?: string } | null)?.error ??
      res.statusText ??
      "Request failed";
    throw new ApiError(res.status, message, data);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, query?: object, signal?: AbortSignal) =>
    apiRequest<T>("GET", path, { query, signal }),
  post: <T>(path: string, body?: unknown) =>
    apiRequest<T>("POST", path, { body }),
  put: <T>(path: string, body?: unknown) => apiRequest<T>("PUT", path, { body }),
  patch: <T>(path: string, body?: unknown) =>
    apiRequest<T>("PATCH", path, { body }),
  delete: <T>(path: string, body?: unknown) =>
    apiRequest<T>("DELETE", path, { body }),
};
