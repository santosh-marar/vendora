import { endpoint } from "@/server/api/http";
import { removeUserRole, userRoleSchema } from "@/server/services/user";

export const DELETE = endpoint({
  access: "user",
  input: userRoleSchema,
  handler: ({ ctx, input }) => removeUserRole(ctx, input),
});
