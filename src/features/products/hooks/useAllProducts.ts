"use client";

import { useQuery } from "@tanstack/react-query";
import { listProducts } from "@/lib/db/products";

// قائمة المنتجات بتتقري مرة واحدة وتتشارك بين الرئيسية والمنتجات المشابهة والـ Hero
// staleTime طويل عشان نوفر قراءات Firestore
export const PRODUCTS_STALE_TIME = 10 * 60 * 1000;

export function useAllProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: listProducts,
    staleTime: PRODUCTS_STALE_TIME,
    gcTime: 30 * 60 * 1000,
  });
}
