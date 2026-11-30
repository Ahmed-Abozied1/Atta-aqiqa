"use client";

import { useQuery } from "@tanstack/react-query";
import { listProductReviews } from "@/lib/db/reviews";

export function useProductReviews(productId: string) {
  return useQuery({
    queryKey: ["reviews", productId],
    queryFn: () => listProductReviews(productId),
    enabled: !!productId,
    staleTime: 10 * 60 * 1000,
  });
}
