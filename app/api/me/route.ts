import { endpoint } from "@/server/api/http";
import { getMyProfile } from "@/server/services/user";

export const GET = endpoint({
  access: "user",
  handler: ({ ctx }) => getMyProfile(ctx),
});
