"use client";

import Link from "next/link";
import { HERO_CONTENT } from "@/features/home/constants/hero-data";
import { AppButton } from "@/components/common/AppButton";
import { useAllProducts } from "@/features/products/hooks/useAllProducts";

export const HeroContent = () => {
    // أحدث منتج خارج مصر (القائمة مرتبة بالأحدث) — من نفس كاش قائمة المنتجات
    const { data: products, isPending: loading } = useAllProducts();
    const firstProduct = products?.find((p) => p.location === "OUTSIDE_EGYPT");
    // الـ slug عشان يفتح الصفحة المبنية مسبقاً
    const firstProductId = firstProduct ? firstProduct.slug ?? firstProduct.id : null;

    if (loading) {
        return (
            <div className="container flex flex-col items-center md:items-start justify-center gap-4 max-[399px]:-mt-60 min-[400px]:max-md:-mt-45 sm:-mt-45 md:mt-0">
                <h1 className="heading-5-bold sm:heading-4-semibold md:heading-2 text-center md:text-right">
                    {HERO_CONTENT.title}
                </h1>
                <p className="heading-6-normal sm:heading-5-normal text-center md:text-right max-w-xl mb-4">
                    {HERO_CONTENT.description}
                </p>
                <AppButton asChild appVariant="secondary" className="px-8" disabled>
                    <span>{HERO_CONTENT.cta.label}</span>
                </AppButton>
            </div>
        );
    }

    return (
        <div className="container flex flex-col items-center md:items-start justify-center gap-4 max-[399px]:-mt-60 min-[400px]:max-md:-mt-45 sm:-mt-45 md:mt-0">
            <h1 className="heading-5-bold sm:heading-4-semibold md:heading-2 text-center md:text-right">
                {HERO_CONTENT.title}
            </h1>

            <p className="heading-6-normal sm:heading-5-normal text-center md:text-right max-w-xl mb-4">
                {HERO_CONTENT.description}
            </p>

            {firstProductId && (
                <AppButton asChild appVariant="secondary" className="px-8">
                    <Link href={`/product/${firstProductId}`}>
                        {HERO_CONTENT.cta.label}
                    </Link>
                </AppButton>
            )}
        </div>
    );
};