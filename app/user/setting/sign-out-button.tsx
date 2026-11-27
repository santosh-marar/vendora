"use client";

import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";

export function SignOutButton() {
  return (
    <Button
      variant="ghost"
      className="text-destructive"
      onClick={() => void signOut()}
    >
      <LogOut className="h-4 w-4" />
      Logout
    </Button>
  );
}
