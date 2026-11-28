"use client";

import { useProduct } from "@/hooks/api/products";
import ProductPage from "@/components/custom/product/product-details";
import { useParams } from "next/navigation";

export default function Page() {
  const params = useParams();
  const productId = params.id as string;

  const product = useProduct(productId, {
    enabled: Boolean(productId),
  });

  return (
    <>
      {/* @ts-ignore */}
      <ProductPage product={product?.data} />
    </>
  );
}
