"use client";

import { PackageX } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import ProductPage from "@/components/custom/product/product-details";
import { ProductDetailsSkeleton } from "@/components/custom/skeletons";
import { StateMessage } from "@/components/custom/state-message";
import { Button } from "@/components/ui/button";
import { useProduct } from "@/hooks/api/products";

export default function Page() {
  const params = useParams();
  const productId = params.id as string;

  const { data, isLoading, isError, error } = useProduct(productId, {
    enabled: Boolean(productId),
  });

  if (isLoading) return <ProductDetailsSkeleton />;

  if (isError || !data) {
    const notFound = error?.status === 404;
    return (
      <StateMessage
        className="min-h-[70vh]"
        tone={notFound ? "neutral" : "error"}
        icon={PackageX}
        title={notFound ? "Product not found" : "Couldn't load this product"}
        description={
          notFound
            ? "It may have been removed or the link is wrong."
            : "Check your connection and try again."
        }
        action={
          <Button asChild variant="outline">
            <Link href="/search">Browse products</Link>
          </Button>
        }
      />
    );
  }

  // @ts-ignore -- ProductPage still uses its own loose product type
  return <ProductPage product={data} />;
}
