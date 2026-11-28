"use client";

import * as React from "react";
import {
  AudioWaveform,
  BookOpen,
  Bot,
  Command,
  Frame,
  GalleryVerticalEnd,
  Map,
  Package,
  PieChart,
  Settings2,
  Shirt,
  SquareTerminal,
  Store,
  User,
  WalletCards,
} from "lucide-react";

import { NavMain } from "@/app/(admin)/_components/ui/nav-main";
import { NavUser } from "@/app/(admin)/_components/ui/nav-user";
import { SidebarBrand } from "@/components/custom/dashboard/sidebar-brand";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useMyProfile } from "@/hooks/api/users";

// This is sample data.
const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: SquareTerminal,
      isActive: true,
      items: [
        {
          title: "Overview",
          url: "/dashboard",
        },
      ],
    },
    {
      title: "Shops",
      url: "/dashboard/shop",
      icon: Store,
      items: [
        {
          title: "Shop",
          url: "/dashboard/shop",
        },
        {
          title: "Shop category",
          url: "/dashboard/shop/category",
        },
      ],
    },
    {
      title: "Products",
      url: "/dashboard/product",
      icon: Shirt,
      items: [
        {
          title: "Product",
          url: "/dashboard/product",
        },
        {
          title: "Product category",
          url: "/dashboard/product/category",
        },
      ],
    },
    {
      title: "Users",
      url: "/dashboard/user",
      icon: User,
      items: [
        {
          title: "User",
          url: "/dashboard/user",
        },
      ],
    },
    {
      title: "Orders",
      url: "/dashboard/order",
      icon: Package,
      items: [
        {
          title: "Order",
          url: "/dashboard/order",
        },
      ],
    },
    {
      title: "Carousel",
      url: "/dashboard/order",
      icon: WalletCards,
      items: [
        {
          title: "Home Carousel",
          url: "/dashboard/home-carousel",
        },
      ],
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: profile } = useMyProfile();
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarBrand area="Admin" />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarFooter>
          <NavUser
            name={profile?.name as string}
            email={profile?.email as string}
            avatar={profile?.image as string}
          />
        </SidebarFooter>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
