// features/dashboard/hooks/useDashboard.ts
"use client"

import { useQuery } from "@tanstack/react-query"
import { fetchDashboardStats } from "../services/dashboard.service"

/** الأرقام الإجمالية (count queries رخيصة) — كاش 10 دقايق */
export function useDashboard() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "dashboard-stats"],
    queryFn: fetchDashboardStats,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  return {
    stats: data ?? null,
    isLoading,
    error: error ? (error instanceof Error ? error.message : "Failed to fetch stats") : null,
    refetch,
  }
}
