import SecondaryNavbar from "@/components/custom/secondary-navbar";
import { Button } from "@/components/ui/button";
import { getSession } from "@/server/auth";
import { SignOutButton } from "./sign-out-button";
import { Heart, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import React from "react";

export default async function Page() {
  const session = await getSession();
  const user = session?.user;
  // console.log("user", user);

  const content = (
    <>
      <SecondaryNavbar pageName="Settings" />
      <div className="container mx-auto max-w-4xl flex flex-col items-start justify-start px-4 py-20">
        <SignOutButton />
        <Button variant={"ghost"} className="" asChild>
          <Link href="/user/wishlist">
            <Heart className="h-4 w-4" />
            Wishlist
            <span className="sr-only">Wishlist</span>
          </Link>
        </Button>
        {user?.role?.includes("admin") && (
          <Button variant={"ghost"} className="text-primary" asChild>
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Admin Dashboard
              <span className="sr-only">Admin Dashboard</span>
            </Link>
          </Button>
        )}
        {user?.role?.includes("admin") && (
          <Button variant={"ghost"} className="text-primary" asChild>
            <Link href="/seller">
              <LayoutDashboard className="h-4 w-4" />
              Seller Dashboard
              <span className="sr-only">Seller dashboard</span>
            </Link>
          </Button>
        )}
      </div>
    </>
  );

  return content;
}
