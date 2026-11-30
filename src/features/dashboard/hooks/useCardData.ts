// features/dashboard/hooks/useCardData.ts
"use client"

import { useState, useCallback, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { Period } from "../types/dashboard.types"
import { fetchActivity, computeCardData } from "../services/dashboard.service"

export type ReturnType_useCardData = ReturnType<typeof useCardData>

/**
 * بيانات الرسوم البيانية: جلبة واحدة لطلبات ومستخدمين آخر سنة (كاش 15 دقيقة)
 * وتغيير الفترة (أسبوعي/شهري/سنوي) بيتحسب على الجهاز من غير قراءات جديدة
 */
export function useCardData(initialPeriod: Period = "weekly") {
  const [period, setPeriod] = useState<Period>(initialPeriod)

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "dashboard-activity"],
    queryFn: fetchActivity,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  })

  const card = useMemo(() => (data ? computeCardData(data, period) : null), [data, period])

  const changePeriod = useCallback((newPeriod: Period) => {
    setPeriod(newPeriod)
  }, [])

  return {
    period,
    usersData: card?.weeklyUsers ?? [],
    ordersData: card?.weeklyOrders ?? [],
    productsData: card?.productTypes ?? [],
    userGrowth: card?.userGrowth ?? 0,
    orderGrowth: card?.orderGrowth ?? 0,
    isLoading,
    changePeriod,
  }
}
