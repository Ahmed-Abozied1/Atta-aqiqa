"use client";

import { useMemo } from "react";
import { Product } from "../types/product.types";
import { useAllProducts } from "./useAllProducts";

// منتجات من نفس المكان (داخل/خارج مصر) — من نفس كاش قائمة المنتجات من غير قراءات زيادة
export const useRelatedProducts = (product: Product | null, limit = 8) => {
  const { data, isPending, error } = useAllProducts();

  const products = useMemo(() => {
    if (!product || !data) return [];
    return data
      .filter((p) => p.id !== product.id && p.location === product.location)
      .slice(0, limit);
  }, [data, product, limit]);

  return { products, loading: isPending, error: error ? error.message : null };
};
