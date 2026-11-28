import { endpoint } from "@/server/api/http";
import { addUserRole, userRoleSchema } from "@/server/services/user";

/** Assign a role to a user. Body: `{ roleId }`. Role hierarchy is checked in the service. */
export const POST = endpoint({
  access: "user",
  input: userRoleSchema,
  status: 201,
  handler: ({ ctx, input }) => addUserRole(ctx, input),
});
