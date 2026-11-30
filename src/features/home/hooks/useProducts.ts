import { useMemo } from 'react'
import { useAllProducts } from '@/features/products/hooks/useAllProducts'
import { Product } from '../types'

interface UseProductsReturn {
  products: Product[]
  loading: boolean
  error: Error | null
  refetch: () => void
}

const LOCATION_BY_TAB = { inside: 'INSIDE_EGYPT', outside: 'OUTSIDE_EGYPT' } as const

// نفس عدد المنتجات اللي كان الـ API بيرجعه لكل تبويب
const MAX_PER_TAB = 10

export function useProducts(activeTab: 'inside' | 'outside'): UseProductsReturn {
  // قراءة واحدة لكل المنتجات (متكاشة) والفلترة على الكلاينت
  const { data, isPending, error, refetch } = useAllProducts()

  const products = useMemo<Product[]>(() => {
    if (!data) return []
    return data
      .filter((p) => p.location === LOCATION_BY_TAB[activeTab])
      .slice(0, MAX_PER_TAB)
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        description: p.description,
        price: p.price,
        imageUrl: p.imageUrl ?? undefined,
        location: p.location,
        beneficiaries: p.beneficiaries,
        reviewsCount: p.reviewsCount,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }))
  }, [data, activeTab])

  return { products, loading: isPending, error: error ?? null, refetch: () => void refetch() }
}
