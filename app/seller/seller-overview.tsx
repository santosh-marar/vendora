"use client";

import { BadgePercent, Layers, Package, ShoppingBag, Store } from "lucide-react";

import { DashboardOverview } from "@/components/custom/dashboard/overview";
import { useSellerDiscounts } from "@/hooks/api/discounts";
import { useSellerOrders } from "@/hooks/api/orders";
import { useShopProducts } from "@/hooks/api/products";
import { useMyShops } from "@/hooks/api/shops";

export function SellerOverview() {
  const shops = useMyShops();
  const shopId = shops.data?.[0]?.id ?? "";
  const hasShop = Boolean(shopId);

  const products = useShopProducts(
    { shopId, page: 1, pageSize: 1 },
    { enabled: hasShop }
  );
  const orders = useSellerOrders({ page: 1, pageSize: 1 }, { enabled: hasShop });
  const discounts = useSellerDiscounts(
    { page: 1, pageSize: 1, isActive: true },
    { enabled: hasShop }
  );

  const pending = orders.data?.filters.orderStatuses.find(
    (s) => s.status === "PENDING"
  )?.count;
  // Without a shop there is nothing to count yet
  const zeroIfNoShop = (v: number | undefined) =>
    shops.data && !hasShop ? 0 : v;

  return (
    <DashboardOverview
      title={shops.data?.[0]?.name ? `Welcome, ${shops.data[0].name}` : "Seller dashboard"}
      subtitle={
        shops.data && !hasShop
          ? "Create your shop to start selling."
          : "Your shop at a glance."
      }
      isLoading={shops.isLoading}
      stats={[
        { label: "Products", value: zeroIfNoShop(products.data?.metadata.total), icon: Package },
        { label: "Order items", value: zeroIfNoShop(orders.data?.metadata.total), icon: ShoppingBag },
        {
          label: "Pending",
          value: zeroIfNoShop(orders.data ? (pending ?? 0) : undefined),
          hint: "Orders waiting on you",
          icon: Layers,
        },
        { label: "Active discounts", value: zeroIfNoShop(discounts.data?.metadata.total), icon: BadgePercent },
      ]}
      shortcuts={
        hasShop || !shops.data
          ? [
              { href: "/seller/product", title: "Products", description: "Add and edit products", icon: Package },
              { href: "/seller/product/variation", title: "Variations", description: "Sizes, colours, stock and prices", icon: Layers },
              { href: "/seller/order", title: "Orders", description: "See what customers bought", icon: ShoppingBag },
              { href: "/seller/discount", title: "Discounts", description: "Run sales on your products", icon: BadgePercent },
              { href: "/seller/shop", title: "Shop", description: "Name, logo and category", icon: Store },
            ]
          : [
              { href: "/seller/shop", title: "Create your shop", description: "Name, logo and category", icon: Store },
            ]
      }
    />
  );
}
