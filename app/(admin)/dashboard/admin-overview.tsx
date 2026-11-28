"use client";

import {
  Images,
  Package,
  ShoppingBag,
  Store,
  Tags,
  Users,
} from "lucide-react";

import { DashboardOverview } from "@/components/custom/dashboard/overview";
import { useAdminOrders } from "@/hooks/api/orders";
import { useShops } from "@/hooks/api/shops";
import { useUsers } from "@/hooks/api/users";

export function AdminOverview() {
  const users = useUsers({ page: 1, pageSize: 1 });
  const orders = useAdminOrders({ page: 1, pageSize: 1 });
  const shops = useShops();

  const pending = orders.data?.filters.orderStatuses.find(
    (s) => s.status === "PENDING"
  )?.count;

  return (
    <DashboardOverview
      title="Dashboard"
      subtitle="Store-wide numbers and admin tools."
      stats={[
        { label: "Customers", value: users.data?.metadata.total, icon: Users },
        { label: "Orders", value: orders.data?.metadata.total, icon: ShoppingBag },
        {
          label: "Pending orders",
          value: orders.data ? (pending ?? 0) : undefined,
          hint: "Waiting for confirmation",
          icon: Package,
        },
        { label: "Shops", value: shops.data?.length, icon: Store },
      ]}
      shortcuts={[
        { href: "/dashboard/order", title: "Orders", description: "Update order and payment status", icon: ShoppingBag },
        { href: "/dashboard/user", title: "Users", description: "Search users and manage roles", icon: Users },
        { href: "/dashboard/shop", title: "Shops", description: "Review and edit seller shops", icon: Store },
        { href: "/dashboard/product/category", title: "Product categories", description: "Organise the catalog", icon: Tags },
        { href: "/dashboard/shop/category", title: "Shop categories", description: "Categories sellers pick from", icon: Tags },
        { href: "/dashboard/home-carousel", title: "Home carousel", description: "Featured deals on the home page", icon: Images },
      ]}
    />
  );
}
