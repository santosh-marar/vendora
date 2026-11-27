import { z } from "zod";

import type { AuthedCtx } from "@/server/api/http";

export const createPostSchema = z.object({ name: z.string().min(1) });

export async function createPost(
  ctx: AuthedCtx,
  input: z.output<typeof createPostSchema>
) {
  return ctx.db.post.create({
    data: {
      name: input.name,
      createdBy: { connect: { id: ctx.session.user.id } },
    },
  });
}

export async function getLatestPost(ctx: AuthedCtx) {
  return ctx.db.post.findFirst({
    orderBy: { createdAt: "desc" },
    where: { createdBy: { id: ctx.session.user.id } },
  });
}

export async function listPosts(ctx: AuthedCtx) {
  return ctx.db.post.findMany({
    where: { createdBy: { id: ctx.session.user.id } },
  });
}

export function getSecretMessage() {
  return "you can now see this secret message!";
}
