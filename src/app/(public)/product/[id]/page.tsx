import type { Metadata } from "next";
import ProductPage from "@/features/products/components";
import { FALLBACK_PRODUCT_ID } from "@/features/products/constants";
import { ProductSchema } from "@/components/common/ProductSchema";
import { fetchProductsAtBuild, fetchProductAtBuild } from "@/lib/db/build";

const BASE_URL = "https://www.ataa-aqiqa.com";

interface PageProps {
  params: Promise<{ id: string }>;
}

// static export: كل المنتجات بتتبني وقت الـ build + صفحة احتياطية "_"
// للمنتجات الجديدة (Firebase Hosting بيعمل rewrite لـ /product/_.html)
export const dynamicParams = false;

export async function generateStaticParams() {
  const products = await fetchProductsAtBuild();
  const ids = new Set(products.map((p) => p.slug ?? p.id));
  ids.add(FALLBACK_PRODUCT_ID);
  return [...ids].map((id) => ({ id }));
}

function decodeParam(id: string) {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const decoded = decodeParam(id);

  if (decoded === FALLBACK_PRODUCT_ID) {
    return { title: "عطاء", robots: { index: false, follow: true } };
  }

  const product = await fetchProductAtBuild(decoded);

  if (!product) return { title: "المنتج غير موجود" };

  const title = `${product.name} | عطاء`;
  const description = product.description
    ? product.description.slice(0, 155)
    : `احجز ${product.name} من مزرعة عطاء بسعر ${product.price} جنيه. ذبيحة موثوقة مع توثيق كامل.`;
  const url = `${BASE_URL}/product/${encodeURIComponent(product.slug ?? product.id)}`;
  const image = product.imageUrl ?? "/images/hero-bg.webp";

  return {
    // القالب في layout بيضيف "| عطاء" لوحده
    title: product.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      locale: "ar_EG",
      siteName: "عطاء",
      images: [{ url: image, width: 800, height: 600, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function page({ params }: PageProps) {
  const { id } = await params;
  const decoded = decodeParam(id);

  // الصفحة الاحتياطية: المنتج بيتحمّل على الكلاينت من اللينك
  if (decoded === FALLBACK_PRODUCT_ID) {
    return <ProductPage id={FALLBACK_PRODUCT_ID} />;
  }

  const initialProduct = await fetchProductAtBuild(decoded);
  const productUrl = initialProduct
    ? `${BASE_URL}/product/${encodeURIComponent(initialProduct.slug ?? initialProduct.id)}`
    : null;

  return (
    <>
      {initialProduct && productUrl && (
        <ProductSchema
          name={initialProduct.name}
          description={initialProduct.description}
          image={initialProduct.imageUrl ?? undefined}
          price={initialProduct.price}
          rating={initialProduct.averageRating}
          reviewCount={initialProduct.reviewsCount}
          url={productUrl}
        />
      )}
      <ProductPage id={decoded} initialProduct={initialProduct} />
    </>
  );
}
