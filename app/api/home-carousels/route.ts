import { endpoint } from "@/server/api/http";
import { createHomeCarousel, listHomeCarousels } from "@/server/services/home-carousel";
import { addHomeCarouselSchema } from "@/validation/home-carousel";

export const GET = endpoint({
  access: "public",
  handler: ({ ctx }) => listHomeCarousels(ctx),
});

export const POST = endpoint({
  access: "admin",
  input: addHomeCarouselSchema,
  status: 201,
  handler: ({ ctx, input }) => createHomeCarousel(ctx, input),
});
