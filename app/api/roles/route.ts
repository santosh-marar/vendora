import { endpoint } from "@/server/api/http";
import { listRoles } from "@/server/services/user";

export const GET = endpoint({
  access: "admin",
  handler: ({ ctx }) => listRoles(ctx),
});
