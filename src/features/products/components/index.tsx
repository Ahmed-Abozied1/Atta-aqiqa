"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProductOverview } from "./ProductOverview";
import { ProductTabs } from "./ProductTabs";
import { RelatedProducts } from "./RelatedProducts";
import { useProduct } from "../hooks/useProduct";
import { useRelatedProducts } from "../hooks/useRelatedProducts";
import { Loading } from "@/components/common/Loading";
import { Product } from "../types/product.types";
import { viewContent } from "@/lib/pixel";
import { FALLBACK_PRODUCT_ID } from "../constants";


interface ProductPageProps {
  id: string;
  initialProduct?: Product | null;
}

function readIdFromLocation(): string | null {
  const last = window.location.pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  if (!last || last === FALLBACK_PRODUCT_ID) return null;
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

export default function ProductPage({ id, initialProduct }: ProductPageProps) {
  const isFallback = id === FALLBACK_PRODUCT_ID;
  // في الصفحة الاحتياطية الـ id الحقيقي بيتقري من اللينك بعد التحميل
  const [resolvedId, setResolvedId] = useState<string | null>(isFallback ? null : id);
  const [resolved, setResolved] = useState(!isFallback);

  useEffect(() => {
    if (!isFallback) return;
    setResolvedId(readIdFromLocation());
    setResolved(true);
  }, [isFallback]);

  const { product, loading: productLoading, error: productError } = useProduct(resolvedId, initialProduct);
  const { products, loading: relatedLoading, error: relatedError } = useRelatedProducts(product);

  useEffect(() => {
    if (product) {
      viewContent({
        content_name: product.name,
        content_ids: [product.id],
        value: product.price,
      });
      if (isFallback) document.title = `${product.name} | عطاء`;
    }
  }, [product, isFallback]);

  if (!resolved || productLoading) {
    return <Loading />;
  }

  if (!product) {
    return (
      <main className="container min-h-[60vh] mt-28 md:mt-36 flex flex-col items-center justify-center gap-4 text-center">
        <h1 className="heading-5-bold md:heading-3-bold text-title">
          {productError ? "حدث خطأ أثناء تحميل المنتج" : "المنتج غير موجود"}
        </h1>
        <Link href="/" className="text-primary text-medium-bold underline">
          العودة للرئيسية
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen relative overflow-hidden">
      <ProductOverview product={product} />
      <ProductTabs product={product} />
      <RelatedProducts products={products} loading={relatedLoading} error={relatedError} />
    </main>
  );
}
