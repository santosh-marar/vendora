import { endpoint } from "@/server/api/http";
import { getLatestPost } from "@/server/services/post";

export const GET = endpoint({
  access: "user",
  handler: ({ ctx }) => getLatestPost(ctx),
});
