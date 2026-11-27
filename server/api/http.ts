import "server-only";

import { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { z, ZodError } from "zod";

import { getSession, type Session } from "@/server/auth";
import { db } from "@/server/db";
import { reviveDates } from "@/lib/json-dates";

/* -------------------------------------------------------------------------- */
/*                                   Errors                                   */
/* -------------------------------------------------------------------------- */

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (message = "Bad request") =>
  new HttpError(400, message);
export const unauthorized = (message = "Unauthorized") =>
  new HttpError(401, message);
export const forbidden = (message = "Forbidden") => new HttpError(403, message);
export const notFound = (message = "Not found") => new HttpError(404, message);
export const conflict = (message = "Conflict") => new HttpError(409, message);

/* -------------------------------------------------------------------------- */
/*                                   Context                                  */
/* -------------------------------------------------------------------------- */

type SessionUser = NonNullable<Session["user"]>;

export type Ctx = {
  db: typeof db;
  session: Session | null;
};

export type AuthedCtx = {
  db: typeof db;
  session: Session & { user: SessionUser };
};

export type Access = "public" | "user" | "seller" | "admin";

const ROLE_REQUIREMENTS: Record<Exclude<Access, "public" | "user">, string[]> =
  {
    seller: ["seller", "admin"],
    admin: ["admin"],
  };

async function createContext(
  access: Access,
  req: NextRequest
): Promise<Ctx | AuthedCtx> {
  const session = await getSession(req.headers);

  if (access === "public") return { db, session };

  if (!session?.user?.id) throw unauthorized();

  if (access !== "user") {
    const allowed = ROLE_REQUIREMENTS[access];
    const roles = session.user.role ?? [];
    if (!roles.some((role) => allowed.includes(role))) {
      throw forbidden("You don't have permission to perform this action");
    }
  }

  return { db, session: { ...session, user: session.user } };
}

/* -------------------------------------------------------------------------- */
/*                               Input parsing                                */
/* -------------------------------------------------------------------------- */

/**
 * Turns URL search params into a plain object.
 * - repeated keys become arrays (`?size=M&size=L` -> `{ size: ["M", "L"] }`)
 * - dotted keys become nested objects (`?filters.brands=x` -> `{ filters: { brands: "x" } }`)
 * Values stay strings; GET schemas coerce them with the `q` helpers below.
 */
function searchParamsToObject(params: URLSearchParams) {
  const result: Record<string, unknown> = {};

  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    const value = values.length > 1 ? values : values[0];

    const path = key.split(".");
    let target = result;
    path.slice(0, -1).forEach((segment) => {
      if (typeof target[segment] !== "object" || target[segment] === null) {
        target[segment] = {};
      }
      target = target[segment] as Record<string, unknown>;
    });
    target[path[path.length - 1]!] = value;
  }

  return result;
}

async function readBody(req: NextRequest): Promise<unknown> {
  const text = await req.text();
  if (!text) return {};
  try {
    return JSON.parse(text, reviveDates);
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
}

/** Query-string coercion helpers for GET endpoint schemas. */
export const q = {
  number: () => z.coerce.number(),
  int: () => z.coerce.number().int(),
  bool: () =>
    z
      .union([z.boolean(), z.enum(["true", "false"])])
      .transform((v) => v === true || v === "true"),
  date: () => z.coerce.date(),
  array: <T extends z.ZodType>(item: T) =>
    z.preprocess(
      (v) => (v === undefined || Array.isArray(v) ? v : [v]),
      z.array(item)
    ),
};

/* -------------------------------------------------------------------------- */
/*                                  Endpoint                                  */
/* -------------------------------------------------------------------------- */

type RouteContext = { params: Promise<Record<string, string | string[]>> };

type HandlerCtx<A extends Access> = A extends "public" ? Ctx : AuthedCtx;

type EndpointOptions<A extends Access, S extends z.ZodType | undefined, R> = {
  access: A;
  /**
   * Validates the request input. Input is the query string for GET/DELETE
   * without a body, otherwise the JSON body; route params (e.g. `[id]`) are
   * merged on top so `{ id }` can be part of the schema.
   */
  input?: S;
  status?: number;
  handler: (args: {
    ctx: HandlerCtx<A>;
    input: S extends z.ZodType ? z.output<S> : undefined;
    req: NextRequest;
  }) => Promise<R> | R;
};

export function endpoint<
  A extends Access,
  S extends z.ZodType | undefined = undefined,
  R = unknown,
>(options: EndpointOptions<A, S, R>) {
  return async (req: NextRequest, route?: RouteContext) => {
    const start = Date.now();
    try {
      const ctx = await createContext(options.access, req);
      const params = (await route?.params) ?? {};

      let input: unknown = undefined;
      if (options.input) {
        const raw =
          req.method === "GET" || req.method === "HEAD"
            ? searchParamsToObject(req.nextUrl.searchParams)
            : await readBody(req);
        const merged =
          raw && typeof raw === "object" && !Array.isArray(raw)
            ? { ...(raw as object), ...params }
            : raw;
        input = options.input.parse(merged);
      }

      const result = await options.handler({
        ctx: ctx as HandlerCtx<A>,
        input: input as S extends z.ZodType ? z.output<S> : undefined,
        req,
      });

      return NextResponse.json(result ?? null, {
        status: options.status ?? 200,
      });
    } catch (error) {
      return toErrorResponse(error, req);
    } finally {
      if (process.env.NODE_ENV === "development") {
        console.log(
          `[API] ${req.method} ${req.nextUrl.pathname} took ${Date.now() - start}ms`
        );
      }
    }
  };
}

function toErrorResponse(error: unknown, req: NextRequest) {
  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: error.message, details: error.details },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.issues
          .map((issue) =>
            issue.path.length
              ? `${issue.path.join(".")}: ${issue.message}`
              : issue.message
          )
          .join("; "),
        issues: error.issues,
        details: z.flattenError(error),
      },
      { status: 400 }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "Record already exists" },
        { status: 409 }
      );
    }
  }

  console.error(`❌ API ${req.method} ${req.nextUrl.pathname} failed:`, error);
  const message =
    error instanceof Error ? error.message : "Internal server error";
  return NextResponse.json({ error: message }, { status: 500 });
}

/** Schema for routes whose only input is the `[id]` path segment. */
export const idParam = z.object({ id: z.string().min(1) });
