import { z } from "zod";

import { notFound, type Ctx } from "@/server/api/http";
import {
  addHomeCarouselSchema,
  updateHomeCarouselSchema,
} from "@/validation/home-carousel";

export async function listHomeCarousels(ctx: Ctx) {
  return ctx.db.homeCarousel.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getHomeCarousel(ctx: Ctx, id: string) {
  const carousel = await ctx.db.homeCarousel.findUnique({ where: { id } });
  if (!carousel) throw notFound("Carousel not found");
  return carousel;
}

export async function createHomeCarousel(
  ctx: Ctx,
  input: z.output<typeof addHomeCarouselSchema>
) {
  const { title, subtitle, price, image, link, bgColor, bgImage } = input;
  return ctx.db.homeCarousel.create({
    data: { title, subtitle, price, image, link, bgColor, bgImage },
  });
}

export async function updateHomeCarousel(
  ctx: Ctx,
  input: z.output<typeof updateHomeCarouselSchema>
) {
  const { id, title, subtitle, price, image, link, bgColor, bgImage } = input;
  return ctx.db.homeCarousel.update({
    where: { id },
    data: { title, subtitle, price, image, link, bgColor, bgImage },
  });
}

export async function deleteHomeCarousel(ctx: Ctx, id: string) {
  return ctx.db.homeCarousel.delete({ where: { id } });
}
