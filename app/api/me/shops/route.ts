import { endpoint } from "@/server/api/http";
import { listMyShops } from "@/server/services/shop";

export const GET = endpoint({
  access: "seller",
  handler: ({ ctx }) => listMyShops(ctx),
});
