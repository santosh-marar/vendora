import { endpoint } from "@/server/api/http";
import { getSecretMessage } from "@/server/services/post";

export const GET = endpoint({
  access: "user",
  handler: () => getSecretMessage(),
});
