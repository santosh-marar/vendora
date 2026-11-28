import { endpoint, idParam } from "@/server/api/http";
import { getUserById } from "@/server/services/user";

export const GET = endpoint({
  access: "admin",
  input: idParam,
  handler: ({ ctx, input }) => getUserById(ctx, input.id),
});
