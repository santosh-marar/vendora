import { endpoint, idParam } from "@/server/api/http";
import { deleteHomeCarousel, getHomeCarousel, updateHomeCarousel } from "@/server/services/home-carousel";
import { deleteHomeCarouselSchema, updateHomeCarouselSchema } from "@/validation/home-carousel";

export const GET = endpoint({
  access: "public",
  input: idParam,
  handler: ({ ctx, input }) => getHomeCarousel(ctx, input.id),
});

export const PATCH = endpoint({
  access: "admin",
  input: updateHomeCarouselSchema,
  handler: ({ ctx, input }) => updateHomeCarousel(ctx, input),
});

export const DELETE = endpoint({
  access: "admin",
  input: deleteHomeCarouselSchema,
  handler: ({ ctx, input }) => deleteHomeCarousel(ctx, input.id),
});
