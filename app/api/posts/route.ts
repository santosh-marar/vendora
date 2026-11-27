import { endpoint } from "@/server/api/http";
import { createPost, createPostSchema, listPosts } from "@/server/services/post";

export const GET = endpoint({
  access: "user",
  handler: ({ ctx }) => listPosts(ctx),
});

export const POST = endpoint({
  access: "user",
  input: createPostSchema,
  status: 201,
  handler: ({ ctx, input }) => createPost(ctx, input),
});
