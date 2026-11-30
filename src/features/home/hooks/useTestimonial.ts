import { useQuery } from '@tanstack/react-query'
import { listTestimonials } from '@/lib/db/reviews'
import { Testimonial } from '../types'

interface UseTestimonialReturn {
  testimonials: Testimonial[]
  loading: boolean
  error: Error | null
  refetch: () => void
}

async function fetchTestimonials(): Promise<Testimonial[]> {
  const reviews = await listTestimonials(10)
  return reviews.map((r) => ({
    id: r.id,
    name: r.name || 'مجهول',
    image: r.image ?? null,
    rating: r.rating,
    comment: r.comment ?? '',
    date: r.createdAt,
  }))
}

export function useTestimonial(): UseTestimonialReturn {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['testimonials'],
    queryFn: fetchTestimonials,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  return {
    testimonials: data ?? [],
    loading: isPending,
    error: error ?? null,
    refetch: () => void refetch(),
  }
}
