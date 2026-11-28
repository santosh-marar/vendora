import { Prisma } from "@prisma/client";
import { z } from "zod";

import type { QueryInput } from "@/lib/api-client";

import { notFound, q, type AuthedCtx, type Ctx } from "@/server/api/http";
import {
  GenericAttributesSchema,
  JacketAttributesSchema,
  PantAttributesSchema,
  ShirtAttributesSchema,
  ShoeAttributesSchema,
  TShirtAttributesSchema,
  UndergarmentAttributesSchema,
} from "@/validation/product/attribute";
import {
  createProductCategorySchema,
  updateProductCategorySchema,
} from "@/validation/product/category";
import {
  createProductSchema,
  updateProductSchema,
} from "@/validation/product/product";
import {
  AgeRangeEnum,
  createProductVariationSchema,
  GenderEnum,
  updateProductVariationSchema,
} from "@/validation/product/variation";

/* -------------------------------------------------------------------------- */
/*                                  Schemas                                   */
/* -------------------------------------------------------------------------- */

const sortBySchema = z.enum(["name", "createdAt", "updatedAt", "price"]);
const sortOrderSchema = z.enum(["asc", "desc"]);

export const listProductsQuery = z.object({
  page: q.int().min(1).default(1),
  pageSize: q.int().min(1).max(100).default(10),
  sortBy: sortBySchema.optional(),
  sortOrder: sortOrderSchema.optional(),
  search: z.string().optional(),
  filters: z
    .object({
      materials: q.array(z.string()).optional(),
      brands: q.array(z.string()).optional(),
      minPrice: q.number().optional(),
      maxPrice: q.number().optional(),
      sizes: q.array(z.string()).optional(),
      colors: q.array(z.string()).optional(),
      genders: q.array(GenderEnum).optional(),
      ageRanges: q.array(AgeRangeEnum).optional(),
      categories: q.array(z.string()).optional(),
    })
    .optional(),
});
export type ListProductsQuery = QueryInput<z.output<typeof listProductsQuery>>;

export const listShopProductsQuery = z.object({
  shopId: z.string().ulid(),
  page: q.int().min(1).default(1),
  pageSize: q.int().min(1).max(100).default(10),
  search: z.string().optional(),
  sortBy: sortBySchema.optional(),
  sortOrder: sortOrderSchema.optional(),
  filters: z
    .object({
      categories: q.array(z.string()).optional(),
      minPrice: q.number().optional(),
      maxPrice: q.number().optional(),
    })
    .optional(),
});
export type ListShopProductsQuery = QueryInput<z.output<typeof listShopProductsQuery>>;

const attributeIncludes = {
  tShirtAttributes: true,
  pantAttributes: true,
  shirtAttributes: true,
  jacketAttributes: true,
  hoodieAttributes: true,
  undergarmentAttributes: true,
  shoeAttributes: true,
  genericAttributes: true,
} as const;

const paginationMeta = (total: number, page: number, pageSize: number) => ({
  total,
  page,
  pageSize,
  totalPages: Math.ceil(total / pageSize),
  hasNextPage: page * pageSize < total,
  hasPreviousPage: page > 1,
});

/** Shared where-clause builder for the public product listings. */
function buildProductFilters(
  input: z.output<typeof listProductsQuery>
): Prisma.ProductWhereInput[] {
  const { search, filters } = input;
  const where: Prisma.ProductWhereInput[] = [];

  if (search) {
    where.push({
      OR: [
        { name: { contains: search, mode: Prisma.QueryMode.insensitive } },
        {
          description: {
            contains: search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
      ],
    });
  }

  if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
    where.push({
      productVariations: {
        some: { price: { gte: filters.minPrice, lte: filters.maxPrice } },
      },
    });
  }
  if (filters?.categories?.length) {
    where.push({ productCategory: { name: { in: filters.categories } } });
  }
  if (filters?.materials?.length) {
    where.push({ material: { in: filters.materials } });
  }
  if (filters?.brands?.length) {
    where.push({ brand: { in: filters.brands } });
  }
  if (filters?.colors?.length) {
    where.push({ productVariations: { some: { color: { in: filters.colors } } } });
  }
  if (filters?.sizes?.length) {
    where.push({ productVariations: { some: { size: { in: filters.sizes } } } });
  }
  if (filters?.genders?.length) {
    where.push({
      productVariations: { some: { gender: { in: filters.genders } } },
    });
  }
  if (filters?.ageRanges?.length) {
    where.push({
      productVariations: { some: { ageRange: { in: filters.ageRanges } } },
    });
  }

  return where;
}

function buildOrderBy(
  sortBy: z.infer<typeof sortBySchema> | undefined,
  sortOrder: z.infer<typeof sortOrderSchema> | undefined
): Prisma.ProductOrderByWithRelationInput {
  if (sortBy && sortBy !== "price") return { [sortBy]: sortOrder ?? "asc" };
  return { createdAt: sortOrder ?? "desc" };
}

const variationPriceOrder = (
  sortBy: z.infer<typeof sortBySchema> | undefined,
  sortOrder: z.infer<typeof sortOrderSchema> | undefined
) =>
  sortBy === "price"
    ? { orderBy: { price: sortOrder ?? "asc" } as const }
    : {};

/* -------------------------------------------------------------------------- */
/*                                  Products                                  */
/* -------------------------------------------------------------------------- */

/** Storefront listing: only products that have at least one attributed variation. */
export async function listStorefrontProducts(
  ctx: Ctx,
  input: z.output<typeof listProductsQuery>
) {
  const { page, pageSize, sortBy, sortOrder } = input;

  const where: Prisma.ProductWhereInput = {
    AND: [
      {
        productVariations: {
          some: {
            OR: [
              { tShirtAttributes: { isNot: null } },
              { pantAttributes: { isNot: null } },
              { shirtAttributes: { isNot: null } },
              { jacketAttributes: { isNot: null } },
              { hoodieAttributes: { isNot: null } },
              { undergarmentAttributes: { isNot: null } },
              { shoeAttributes: { isNot: null } },
              { genericAttributes: { isNot: null } },
            ],
          },
        },
      },
      ...buildProductFilters(input),
    ],
  };

  const [
    products,
    total,
    priceRange,
    categories,
    availableMaterials,
    availableBrands,
    availableSizes,
    availableColors,
  ] = await Promise.all([
    ctx.db.product.findMany({
      where,
      include: {
        productCategory: true,
        productVariations: {
          select: {
            id: true,
            price: true,
            discountPrice: true,
            stock: true,
            image: true,
            size: true,
            color: true,
            gender: true,
            ageRange: true,
          },
          ...variationPriceOrder(sortBy, sortOrder),
        },
      },
      orderBy: buildOrderBy(sortBy, sortOrder),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    ctx.db.product.count({ where }),
    ctx.db.productVariation.aggregate({
      _min: { price: true },
      _max: { price: true },
    }),
    ctx.db.productCategory.findMany({
      select: { id: true, name: true, _count: { select: { products: true } } },
    }),
    ctx.db.product.findMany({
      select: { material: true },
      distinct: ["material"],
      where: { material: { not: null } },
    }),
    ctx.db.product.findMany({
      select: { brand: true },
      distinct: ["brand"],
      where: { brand: { not: null } },
    }),
    ctx.db.productVariation.findMany({
      select: { size: true },
      distinct: ["size"],
    }),
    ctx.db.productVariation.findMany({
      select: { color: true },
      distinct: ["color"],
    }),
  ]);

  return {
    products,
    metadata: paginationMeta(total, page, pageSize),
    filters: {
      priceRange: {
        min: priceRange._min.price ?? 0,
        max: priceRange._max.price ?? 0,
      },
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        productCount: c._count.products,
      })),
      materials: availableMaterials
        .map((m) => m.material)
        .filter((m): m is string => m !== null),
      brands: availableBrands
        .map((b) => b.brand)
        .filter((b): b is string => b !== null),
      sizes: availableSizes.map((s) => s.size),
      colors: availableColors.map((c) => c.color),
      genders: GenderEnum.options,
      ageRanges: AgeRangeEnum.options,
    },
  };
}

/** Full listing of every product, including shop and all variation attributes. */
export async function listAllProducts(
  ctx: Ctx,
  input: z.output<typeof listProductsQuery>
) {
  const { page, pageSize, sortBy, sortOrder } = input;
  const conditions = buildProductFilters(input);
  const where: Prisma.ProductWhereInput = conditions.length
    ? { AND: conditions }
    : {};

  const [
    products,
    total,
    priceRange,
    availableMaterials,
    availableBrands,
    availableSizes,
    availableColors,
    categories,
  ] = await Promise.all([
    ctx.db.product.findMany({
      where,
      include: {
        shop: true,
        productCategory: true,
        productVariations: {
          include: attributeIncludes,
          ...variationPriceOrder(sortBy, sortOrder),
        },
      },
      orderBy: buildOrderBy(sortBy, sortOrder),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    ctx.db.product.count({ where }),
    ctx.db.productVariation.aggregate({
      _min: { price: true },
      _max: { price: true },
    }),
    ctx.db.product.findMany({
      select: { material: true },
      distinct: ["material"],
      where: { material: { not: null } },
    }),
    ctx.db.product.findMany({
      select: { brand: true },
      distinct: ["brand"],
      where: { brand: { not: null } },
    }),
    ctx.db.productVariation.findMany({
      select: { size: true },
      distinct: ["size"],
    }),
    ctx.db.productVariation.findMany({
      select: { color: true },
      distinct: ["color"],
    }),
    ctx.db.productCategory.findMany({
      select: { id: true, name: true, _count: { select: { products: true } } },
    }),
  ]);

  return {
    products,
    metadata: paginationMeta(total, page, pageSize),
    filters: {
      priceRange: { min: priceRange._min.price, max: priceRange._max.price },
      materials: availableMaterials
        .map((m) => m.material)
        .filter((m): m is string => m !== null),
      brands: availableBrands
        .map((b) => b.brand)
        .filter((b): b is string => b !== null),
      sizes: availableSizes.map((s) => s.size),
      colors: availableColors.map((c) => c.color),
      genders: GenderEnum.options,
      ageRanges: AgeRangeEnum.options,
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        productCount: c._count.products,
      })),
    },
  };
}

/** Seller view of the products in one of their shops. */
export async function listShopProducts(
  ctx: AuthedCtx,
  input: z.output<typeof listShopProductsQuery>
) {
  const { shopId, page, pageSize, search, sortBy, sortOrder, filters } = input;

  const conditions: Prisma.ProductWhereInput[] = [{ shopId }];

  if (search) {
    conditions.push({
      OR: [
        { name: { contains: search, mode: Prisma.QueryMode.insensitive } },
        {
          description: {
            contains: search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
      ],
    });
  }
  if (filters?.categories?.length) {
    conditions.push({ productCategory: { name: { in: filters.categories } } });
  }
  if (filters?.minPrice || filters?.maxPrice) {
    conditions.push({
      productVariations: {
        some: { price: { gte: filters.minPrice, lte: filters.maxPrice } },
      },
    });
  }

  const where: Prisma.ProductWhereInput = { AND: conditions };

  const [products, total] = await Promise.all([
    ctx.db.product.findMany({
      where,
      include: {
        shop: true,
        productCategory: true,
        productVariations: {
          include: attributeIncludes,
          ...variationPriceOrder(sortBy, sortOrder),
        },
      },
      orderBy: buildOrderBy(sortBy, sortOrder),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    ctx.db.product.count({ where }),
  ]);

  const availableFilters = await ctx.db.productCategory.findMany({
    where: { products: { some: { shopId } } },
    select: { id: true, name: true, _count: { select: { products: true } } },
  });

  const priceRange = await ctx.db.productVariation.aggregate({
    where: { product: { shopId } },
    _min: { price: true },
    _max: { price: true },
  });

  return {
    products,
    metadata: paginationMeta(total, page, pageSize),
    filters: {
      categories: availableFilters,
      priceRange: { min: priceRange._min.price, max: priceRange._max.price },
    },
  };
}

export async function getProduct(ctx: Ctx, id: string) {
  const product = await ctx.db.product.findUnique({
    where: { id },
    include: {
      shop: true,
      productCategory: true,
      productVariations: { include: attributeIncludes },
    },
  });
  if (!product) throw notFound("Product not found");
  return product;
}

export async function createProduct(
  ctx: AuthedCtx,
  input: z.output<typeof createProductSchema>
) {
  return ctx.db.product.create({
    data: { ...input, createdAt: new Date(), updatedAt: new Date() },
    select: { id: true },
  });
}

export async function updateProduct(
  ctx: AuthedCtx,
  input: z.output<typeof updateProductSchema>
) {
  const { id, ...rest } = input;
  return ctx.db.product.update({
    where: { id },
    data: { ...rest, updatedAt: new Date() },
  });
}

export async function deleteProduct(ctx: AuthedCtx, id: string) {
  await ctx.db.product.delete({ where: { id } });
  return { success: true };
}

/* -------------------------------------------------------------------------- */
/*                             Product categories                             */
/* -------------------------------------------------------------------------- */

export async function listProductCategories(ctx: Ctx) {
  return ctx.db.productCategory.findMany({
    include: {
      parentCategory: true,
      subCategories: { include: { subCategories: true } },
    },
  });
}

export async function createProductCategory(
  ctx: AuthedCtx,
  input: z.output<typeof createProductCategorySchema>
) {
  return ctx.db.productCategory.create({ data: { ...input } });
}

export async function updateProductCategory(
  ctx: AuthedCtx,
  input: z.output<typeof updateProductCategorySchema>
) {
  const { id, ...rest } = input;
  return ctx.db.productCategory.update({
    where: { id },
    data: { ...rest, updatedAt: new Date() },
  });
}

export async function deleteProductCategory(ctx: AuthedCtx, id: string) {
  await ctx.db.productCategory.delete({ where: { id } });
  return { success: true };
}

/* -------------------------------------------------------------------------- */
/*                             Product variations                             */
/* -------------------------------------------------------------------------- */

export async function listProductVariations(ctx: Ctx) {
  return ctx.db.productVariation.findMany({
    include: {
      product: { include: { shop: true, productCategory: true } },
    },
  });
}

export async function createProductVariation(
  ctx: AuthedCtx,
  input: z.output<typeof createProductVariationSchema>
) {
  // `attributes` live in their own tables (see upsertVariationAttributes)
  const { attributes, ...variationData } = input;

  return ctx.db.productVariation.create({
    data: { ...variationData, createdAt: new Date(), updatedAt: new Date() },
    select: { id: true },
  });
}

export async function updateProductVariation(
  ctx: AuthedCtx,
  input: z.output<typeof updateProductVariationSchema>
) {
  const { id, attributes, ...data } = input;
  return ctx.db.productVariation.update({ where: { id }, data });
}

export async function deleteProductVariation(ctx: AuthedCtx, id: string) {
  return ctx.db.productVariation.delete({ where: { id } });
}

/* -------------------------------------------------------------------------- */
/*                            Variation attributes                            */
/* -------------------------------------------------------------------------- */

export const attributeSchemas = {
  tshirt: TShirtAttributesSchema,
  pant: PantAttributesSchema,
  shoe: ShoeAttributesSchema,
  shirt: ShirtAttributesSchema,
  jacket: JacketAttributesSchema,
  undergarment: UndergarmentAttributesSchema,
  generic: GenericAttributesSchema,
} as const;

export type AttributeType = keyof typeof attributeSchemas;

export const attributeTypeSchema = z.enum(
  Object.keys(attributeSchemas) as [AttributeType, ...AttributeType[]]
);

export async function upsertVariationAttributes(
  ctx: AuthedCtx,
  type: AttributeType,
  productVariationId: string,
  rawAttributes: unknown
) {
  const where = { productVariationId };

  switch (type) {
    case "tshirt": {
      const attributes = TShirtAttributesSchema.parse(rawAttributes);
      return ctx.db.tShirtAttributes.upsert({
        where,
        create: { ...attributes, productVariationId },
        update: attributes,
      });
    }
    case "pant": {
      const attributes = PantAttributesSchema.parse(rawAttributes);
      return ctx.db.pantAttributes.upsert({
        where,
        create: { ...attributes, productVariationId },
        update: attributes,
      });
    }
    case "shoe": {
      const attributes = ShoeAttributesSchema.parse(rawAttributes);
      return ctx.db.shoeAttributes.upsert({
        where,
        create: { ...attributes, productVariationId },
        update: attributes,
      });
    }
    case "shirt": {
      const attributes = ShirtAttributesSchema.parse(rawAttributes);
      return ctx.db.shirtAttributes.upsert({
        where,
        create: { ...attributes, productVariationId },
        update: attributes,
      });
    }
    case "jacket": {
      const attributes = JacketAttributesSchema.parse(rawAttributes);
      return ctx.db.jacketAttributes.upsert({
        where,
        create: { ...attributes, productVariationId },
        update: attributes,
      });
    }
    case "undergarment": {
      const attributes = UndergarmentAttributesSchema.parse(rawAttributes);
      return ctx.db.undergarmentAttributes.upsert({
        where,
        create: { ...attributes, productVariationId },
        update: attributes,
      });
    }
    case "generic": {
      const attributes = GenericAttributesSchema.parse(rawAttributes);
      return ctx.db.genericAttributes.upsert({
        where,
        create: { attributes: attributes.attributes as any, productVariationId },
        update: { attributes: attributes.attributes as any },
      });
    }
  }
}
