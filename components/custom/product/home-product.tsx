"use client";

import { PackageSearch, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { ProductGridSkeleton } from "@/components/custom/skeletons";
import { StateMessage } from "@/components/custom/state-message";
import { Button } from "@/components/ui/button";
import { useStorefrontProducts } from "@/hooks/api/products";
import { staggerDelay } from "@/lib/format";

import { ProductCard } from "./product-card";

const GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5";

const HomeProduct = () => {
  const { data, isLoading, isError, refetch, isRefetching } =
    useStorefrontProducts({ page: 1, pageSize: 10 });

  return (
    <section
      aria-labelledby="latest-products"
      className="mx-auto w-full max-w-7xl px-4 py-6 lg:py-10"
    >
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 id="latest-products" className="text-xl font-semibold sm:text-2xl">
          Latest arrivals
        </h2>
        <Link
          href="/search"
          className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Browse all
        </Link>
      </div>

      {isLoading ? (
        <ProductGridSkeleton count={10} />
      ) : isError ? (
        <StateMessage
          tone="error"
          icon={TriangleAlert}
          title="Couldn't load products"
          description="Check your connection and try again."
          action={
            <Button
              variant="outline"
              onClick={() => refetch()}
              disabled={isRefetching}
            >
              {isRefetching ? "Retrying…" : "Try again"}
            </Button>
          }
        />
      ) : !data?.products.length ? (
        <StateMessage
          icon={PackageSearch}
          title="No products yet"
          description="New arrivals will show up here soon."
        />
      ) : (
        <div className={GRID}>
          {data.products.map((product, index) => (
            <ProductCard
              key={product.id}
              {...product}
              priority={index < 4}
              // Short stagger so the grid settles in; never blocks clicks
              className="animate-rise-in"
              style={staggerDelay(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default HomeProduct;
