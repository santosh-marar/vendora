import { endpoint } from "@/server/api/http";
import { listUsers, listUsersQuery } from "@/server/services/user";

export const GET = endpoint({
  access: "admin",
  input: listUsersQuery,
  handler: ({ ctx, input }) => listUsers(ctx, input),
});
