"use client"

import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { fetchActivity, computeCardData, fetchDashboardStats } from "@/features/dashboard/services/dashboard.service"
import { Statistics } from "../types/statistics.types"

// نفس مصادر بيانات لوحة التحكم (Firestore) بنفس مفاتيح الكاش — مفيش قراءات زيادة
async function loadStatistics(): Promise<Statistics> {
  const [stats, activity] = await Promise.all([fetchDashboardStats(), fetchActivity()])
  const weekly = computeCardData(activity, "weekly")
  return {
    totalUsers: stats.totalUsers,
    totalOrders: stats.totalOrders,
    userGrowth: weekly.userGrowth,
    orderGrowth: weekly.orderGrowth,
    weeklyUsersData: weekly.weeklyUsers,
    weeklyOrdersData: weekly.weeklyOrders,
    productTypesData: weekly.productTypes,
    averageRating: stats.averageRating,
    ratingDistribution: { ...stats.ratingDistribution },
    totalReviews: stats.totalReviews,
  }
}

export function useStatistics() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "statistics"],
    queryFn: async () => {
      try {
        return await loadStatistics()
      } catch (err) {
        toast.error('حدث خطأ في تحميل الإحصائيات')
        throw err
      }
    },
    staleTime: 10 * 60 * 1000,
  })

  return {
    stats: data ?? null,
    loading: isLoading,
    error: error ? (error instanceof Error ? error.message : 'Failed to load statistics') : null,
    refetch,
  }
}
