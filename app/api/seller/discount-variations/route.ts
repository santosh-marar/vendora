import { endpoint } from "@/server/api/http";
import { listSellerVariationDiscounts } from "@/server/services/discount";

/** Active discount <-> product variation links for the current seller's shop. */
export const GET = endpoint({
  access: "user",
  handler: ({ ctx }) => listSellerVariationDiscounts(ctx),
});
