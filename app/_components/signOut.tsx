"use client";

import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";

export function SignOut() {
  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <Button
      onClick={handleSignOut}
      variant="destructive"
      className="rounded-sm w-full"
      size="sm"
    >
      Sign Out
    </Button>
  );
}
