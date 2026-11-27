import { z } from "zod";

import { endpoint } from "@/server/api/http";
import { attributeTypeSchema, upsertVariationAttributes } from "@/server/services/product";

/**
 * Create or replace a variation's category-specific attributes.
 * `type` is one of: tshirt, pant, shoe, shirt, jacket, undergarment, generic.
 * Body: `{ attributes: {...} }`
 */
export const PUT = endpoint({
  access: "seller",
  input: z.object({
    id: z.string(),
    type: attributeTypeSchema,
    attributes: z.unknown(),
  }),
  handler: ({ ctx, input }) =>
    upsertVariationAttributes(ctx, input.type, input.id, input.attributes),
});
