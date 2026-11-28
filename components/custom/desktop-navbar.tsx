"use client";

import Link from "next/link";
import { ShoppingCart, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import AvatarDropdown from "./avatar-dropdown";
import { NotificationBell } from "./notification-bell";

export function DesktopNavbar() {
  const session = useSession();
  const user = session?.data?.user;

  return (
    // Translucent bar: content scrolls underneath instead of behind an opaque strip
    <header className="glass-bar sticky top-0 z-50 w-full border-b border-border/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <Link
          href="/"
          className="hidden shrink-0 text-xl font-bold tracking-tight md:block"
        >
          Vendora
        </Link>

        {/* Opens the search page; a link, so it works from the keyboard too */}
        <Link
          href="/search"
          className="mx-auto flex h-11 w-full max-w-2xl items-center gap-2 rounded-full border bg-background/70 px-4 text-sm text-muted-foreground outline-none transition-[border-color,box-shadow] hover:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Search className="size-4 shrink-0" />
          <span className="truncate">Search for products</span>
        </Link>

        {/* Notifications are reachable on every screen size */}
        <NotificationBell className="size-11 shrink-0" />

        <div className="hidden items-center gap-2 md:flex">
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="size-11 rounded-full"
          >
            <Link href="/user/cart" aria-label="Cart">
              <ShoppingCart className="size-5" />
            </Link>
          </Button>
          {user ? (
            <AvatarDropdown user={user} />
          ) : (
            <Button asChild className="rounded-full">
              <Link href="/auth/login">Log in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
