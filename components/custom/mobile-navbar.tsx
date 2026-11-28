"use client";

import { CircleUser, Home, Search, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type React from "react"; // Import for React types

const navItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/search", icon: Search, label: "Search" },
  { href: "/user/cart", icon: ShoppingCart, label: "Cart" },
  { href: "/user/profile", icon: CircleUser, label: "Profile" },
];

function MobileNavbar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="glass-bar fixed inset-x-0 bottom-0 z-40 border-t border-border/60 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex h-14 items-stretch justify-around">
        {navItems.map((item) => (
          <li key={item.href} className="flex-1">
            <NavItem
              {...item}
              isActive={
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href)
              }
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface NavItemProps {
  href: string;
  icon: React.ElementType;
  label: string;
  isActive: boolean;
}

function NavItem({ href, icon: Icon, label, isActive }: NavItemProps) {
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex h-full flex-col items-center justify-center gap-0.5 outline-none",
        "transition-[color,transform] duration-150 ease-snappy active:scale-95 motion-reduce:active:scale-100",
        "focus-visible:bg-accent",
        isActive ? "text-foreground" : "text-muted-foreground"
      )}
    >
      <Icon className="size-5" strokeWidth={isActive ? 2.4 : 2} />
      <span className={cn("text-[11px]", isActive && "font-semibold")}>
        {label}
      </span>
    </Link>
  );
}

export default MobileNavbar;
