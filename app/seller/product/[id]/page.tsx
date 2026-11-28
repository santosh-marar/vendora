"use client";
import { Suspense } from "react";
import { notFound, useParams } from "next/navigation";
import { useProduct, useProductCategories } from "@/hooks/api/products";
import { useShops } from "@/hooks/api/shops";
import { UpdateProductForm } from "../../_components/custom/product/form/update-product";
import { TableSkeleton } from "@/components/custom/skeletons";

export default function ProductPage() {
  const params = useParams(); 
  const productId = params.id as string; 

  const {
    data: product,
    isLoading,
    error,
  } = useProduct(productId);
  const { data: shops } = useShops();
  // const { data: categories } = useProductCategories();

  if (isLoading)
    return (
      <div className="container mx-auto p-4 lg:p-8">
        <TableSkeleton rows={6} columns={2} />
      </div>
    );
  if (error) return <div>Error: {error.message}</div>;
  if (!product) return notFound();

  return (
    <div className="container mx-auto p-4 lg:p-8">
      <Suspense fallback={<TableSkeleton rows={6} columns={2} />}>
        <UpdateProductForm
          // @ts-ignore
          initialData={product}
          shops={shops || []}
          // categories={categories || []}
        />
      </Suspense>
    </div>
  );
}
