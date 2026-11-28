"use client";

import { CreateProductForm } from "./form/create-product";
import { useProductCategories } from "@/hooks/api/products";
import { useMyShops } from "@/hooks/api/shops";
import { ProductsTable } from "./products-table";

export default function ProductManagerComponent() {
  const { data: shops } = useMyShops();
  const { data: categories } = useProductCategories();

  if (!shops || !categories) {
    return <div className="container mx-auto p-4 lg:p-8">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-4 lg:p-8">
      <h1 className="text-2xl font-bold">Products</h1>
      <div className="grid grid-cols-6 gap-4 lg:gap-8">
        <div className="col-span-2">
          <CreateProductForm shops={shops} categories={categories} />
        </div>
        <div className="col-span-4">
          <ProductsTable shops={shops} categories={categories} />
        </div>
      </div>
    </div>
  );
}
