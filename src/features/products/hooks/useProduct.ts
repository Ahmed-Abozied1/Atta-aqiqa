"use client";

import { useQuery } from "@tanstack/react-query";
import { getProduct } from "@/lib/db/products";
import { Product } from "../types/product.types";

/**
 * المنتج بالـ id أو الـ slug.
 * بيانات الـ build (initialProduct) بتظهر فوراً وبعدين بتتحدث مرة من Firestore (السعر ممكن يكون اتغير)
 */
export function useProduct(idOrSlug: string | null, initialProduct?: Product | null) {
  const query = useQuery({
    queryKey: ["product", idOrSlug],
    queryFn: () => getProduct(idOrSlug!),
    enabled: !!idOrSlug,
    initialData: initialProduct ?? undefined,
    // بيانات الـ build تعتبر قديمة → تحديث واحد على الكلاينت
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
  });

  return {
    product: query.data ?? null,
    loading: query.isPending && !!idOrSlug,
    error: query.error ? query.error.message : null,
    refetch: query.refetch,
  };
}
