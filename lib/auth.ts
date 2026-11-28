import { HttpError } from "@/server/api/errors";
import { db } from "@/server/db";
import { USER_ROLE } from "@/constants";

/**
 * Verify if user is either admin/super_admin OR the owner of a shop
 */
export async function isAdminOrShopOwner(
  user: { id: string; role: USER_ROLE[] },
  shopId: string
): Promise<true> {
  // Admins always pass
  if (user.role.some((r) => ["admin", "super_admin"].includes(r)))
    return true;

  // Non-admins must be the shop owner
  const shop = await db.shop.findUnique({
    where: { id: shopId },
    select: { ownerId: true },
  });

  if (!shop)
    throw new HttpError(404, "Shop not found");
  if (shop.ownerId !== user.id) {
    throw new HttpError(403, "Only shop owners or admins can perform this action");
  }

  return true;
}

/**
 * Verify product ownership
 */
export async function verifyProductOwnership(
  user: { id: string; role: USER_ROLE[] },
  productId: string
): Promise<true> {
  // Admins bypass ownership checks
  if (user.role.some((r) => ["admin", "super_admin"].includes(r)))
    return true;

  const product = await db.product.findUnique({
    where: { id: productId },
    select: { shop: { select: { ownerId: true } } },
  });

  if (!product)
    throw new HttpError(404, "Product not found");
  if (product.shop.ownerId !== user.id) {
    throw new HttpError(403, "You don't own this product");
  }

  return true;
}
