import Image from "next/image";
import Link from "next/link";

import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

import { WishlistActions } from "../wishlist-button";

interface ProductVariation {
  id: string;
  image: string[];
  price: number;
  discountPrice: number | null;
  stock: number;
}

interface ProductCardProps {
  id: string;
  name: string;
  description: string;
  brand: string | null;
  image: string | null;
  productVariations: ProductVariation[];
  className?: string;
  style?: React.CSSProperties;
  /** Load the image eagerly (first row above the fold). */
  priority?: boolean;
}

/** Percentage off for a variation that has a discount price. */
export const calculateDiscount = (variation?: {
  price?: number;
  discountPrice?: number | null;
}) => {
  if (variation?.price && variation?.discountPrice) {
    return Math.round(
      ((variation.price - variation.discountPrice) / variation.price) * 100
    );
  }
  return 0;
};

export function ProductCard({
  id,
  name,
  description,
  brand,
  image,
  productVariations = [],
  className,
  style,
  priority,
}: ProductCardProps) {
  const discount = Math.max(0, ...productVariations.map(calculateDiscount));
  const discounted = productVariations.find((v) => v.discountPrice);
  const base = productVariations[0];
  const soldOut =
    productVariations.length > 0 && productVariations.every((v) => v.stock <= 0);

  return (
    <div className={cn("group relative", className)} style={style}>
      <Link
        href={`/product/${id}`}
        className={cn(
          "block overflow-hidden rounded-xl border bg-card outline-none",
          "transition-[transform,box-shadow] duration-200 ease-snappy",
          "hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]",
          "focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "motion-reduce:transform-none"
        )}
      >
        <div className="relative aspect-square overflow-hidden bg-muted">
          <Image
            src={image || "/placeholder.svg"}
            alt={name}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={cn(
              "object-cover transition-transform duration-300 ease-snappy group-hover:scale-[1.04] motion-reduce:transform-none",
              soldOut && "opacity-60"
            )}
          />
          {discount > 0 && !soldOut && (
            <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              −{discount}%
            </span>
          )}
          {soldOut && (
            <span className="absolute left-2 top-2 rounded-full bg-foreground/85 px-2 py-0.5 text-[11px] font-semibold text-background">
              Sold out
            </span>
          )}
        </div>

        <div className="space-y-1 p-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="line-clamp-1 text-sm font-medium">{name}</h3>
            {brand && (
              <span className="shrink-0 text-[11px] uppercase tracking-wide text-muted-foreground">
                {brand}
              </span>
            )}
          </div>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {description}
          </p>
          <div className="flex items-baseline gap-2 pt-1" data-price>
            {discounted ? (
              <>
                <span className="text-sm font-semibold">
                  {formatPrice(discounted.discountPrice)}
                </span>
                <span className="text-xs text-muted-foreground line-through">
                  {formatPrice(discounted.price)}
                </span>
              </>
            ) : (
              <span className="text-sm font-semibold">
                {formatPrice(base?.price)}
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Outside the link so tapping the heart never opens the product */}
      {base && <WishlistActions productId={id} variationId={base.id} />}
    </div>
  );
}
