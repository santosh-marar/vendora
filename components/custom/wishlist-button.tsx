"use client";

import { useSession } from "@/lib/auth-client";
import { Heart, HeartOff, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMoveWishlistItemToCart, useToggleWishlistItem, useWishlist } from "@/hooks/api/cart";
import { useRouter } from "next/navigation";
import { MouseEvent } from "react";
import { handleError } from "@/lib/zod-error";

export function WishlistActions({
  productId,
  variationId,
}: {
  productId: string;
  variationId?: string | null;
}) {
  const router = useRouter();

  // Prevent event bubbling to parent links
  const handleAction = (e: MouseEvent, callback: () => void) => {
    e.preventDefault();
    e.stopPropagation();
    callback();
  };

  // Toggle wishlist
  const { mutate: toggleWishlist, isPending: isToggling } =
    useToggleWishlistItem({
      onSuccess: () => {
      },
      onError: (error) => {
        handleError(error);
      },
    });

  // Move to cart
  const { mutate: moveToCart, isPending: isMoving } =
    useMoveWishlistItemToCart({
      onSuccess: () => {
        router.refresh();
      },
    });

  // Check if item is in wishlist
  const { status } = useSession();
  const { data: wishlist } = useWishlist({ enabled: status === "authenticated" });
  const isInWishlist = wishlist?.items?.some(
    (item) =>
      item.productId === productId &&
      item.productVariationId === (variationId || null)
  );

  // Don't render if no variation exists but product requires one
  if (variationId === undefined) return null;

  return (
    <div
      className="glass-bar absolute right-2 top-2 z-10 flex flex-col overflow-hidden rounded-full shadow-sm ring-1 ring-black/5"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Wishlist toggle button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={(e) =>
          handleAction(e, () =>
            toggleWishlist({ productId, variationId: variationId || undefined })
          )
        }
        disabled={isToggling}
        className="size-8 rounded-full"
        aria-pressed={isInWishlist}
        aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
      >
        <Heart
          className={
            isInWishlist ? "size-4 fill-red-600 text-red-600" : "size-4"
          }
        />
      </Button>

      {/* Move to cart button (only shows if in wishlist) */}
      {isInWishlist && (
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) =>
            handleAction(e, () =>
              moveToCart({
                productId,
                variationId: variationId || undefined,
                quantity: 1,
              })
            )
          }
          disabled={isMoving}
          className="size-8 rounded-full"
          aria-label="Move to cart"
        >
          <ShoppingCart className="size-4" />
        </Button>
      )}
    </div>
  );
}