// إحصائيات لوحة التحكم من Firestore مباشرة (مفيش API)
// - الأرقام الإجمالية بـ aggregation queries (قراءة واحدة لكل 1000 مستند)
// - الرسوم البيانية من جلبة واحدة لطلبات/مستخدمين آخر سنة، والحساب على الجهاز
//   (الكاش في react-query ≥ 10 دقايق عشان ما نستهلكش حد القراءات المجاني)
import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  Timestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import { fromSnap } from "@/lib/db/helpers"
import { countOrders } from "@/lib/db/orders"
import { countUsers } from "@/lib/db/users"
import type { OrderDoc, UserDoc } from "@/lib/db/types"
import {
  CardData,
  DashboardStatistics,
  Period,
  ProductTypesData,
  RatingDistribution,
  WeeklyDataPoint,
} from "../types/dashboard.types"

/** أقصى عدد مستندات في جلبة الرسوم البيانية */
const MAX_DOCS = 1000

const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]

export type ActivityOrder = Pick<OrderDoc, "createdAt" | "intent" | "productId" | "productName" | "status" | "totalPrice">

export interface ActivityData {
  orders: ActivityOrder[]
  userDates: string[]
}

function oneYearAgoMinusWeek(): Date {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 1)
  d.setDate(d.getDate() - 7)
  return d
}

/** الطلبات (مؤرشفة وغير مؤرشفة) والمستخدمين الجدد في آخر سنة — جلبة واحدة لكل كولكشن */
export async function fetchActivity(): Promise<ActivityData> {
  const since = Timestamp.fromDate(oneYearAgoMinusWeek())
  const [ordersSnap, usersSnap] = await Promise.all([
    getDocs(query(collection(db, "orders"), where("createdAt", ">=", since), orderBy("createdAt", "desc"), limit(MAX_DOCS))),
    getDocs(query(collection(db, "users"), where("createdAt", ">=", since), orderBy("createdAt", "desc"), limit(MAX_DOCS))),
  ])
  return {
    orders: ordersSnap.docs.map((d) => {
      const o = fromSnap<OrderDoc>(d)
      return {
        createdAt: o.createdAt,
        intent: o.intent,
        productId: o.productId,
        productName: o.productName,
        status: o.status,
        totalPrice: o.totalPrice,
      }
    }),
    userDates: usersSnap.docs.map((d) => fromSnap<UserDoc>(d).createdAt),
  }
}

function periodStart(period: Period): Date {
  const date = new Date()
  switch (period) {
    case "monthly": date.setMonth(date.getMonth() - 1); break
    case "yearly": date.setFullYear(date.getFullYear() - 1); break
    default: date.setDate(date.getDate() - 7); break
  }
  return date
}

function growth(current: number, previous: number): number {
  if (previous === 0 && current === 0) return 0
  if (previous === 0 && current > 0) return Number(current.toFixed(2))
  return Number((((current - previous) / previous) * 100).toFixed(2))
}

function emptyDays(): WeeklyDataPoint[] {
  return DAYS.map((day) => ({ name: day, users: 0, bookings: 0, purchases: 0 }))
}

/** نفس حسابات /api/statistics/card-data القديمة لكن على الجهاز */
export function computeCardData(data: ActivityData, period: Period): CardData {
  const start = periodStart(period)
  const startMs = start.getTime()
  // الفترة السابقة = 7 أيام قبل بداية الفترة (زي المنطق القديم)
  const prevStartMs = startMs - 7 * 24 * 60 * 60 * 1000

  const weeklyUsers = emptyDays()
  let currentUsers = 0
  let previousUsers = 0
  for (const iso of data.userDates) {
    const t = new Date(iso)
    const ms = t.getTime()
    if (ms >= startMs) {
      weeklyUsers[t.getDay()].users++
      currentUsers++
    } else if (ms >= prevStartMs) {
      previousUsers++
    }
  }

  const weeklyOrders = emptyDays()
  const byProduct = new Map<string, { name: string; value: number }>()
  let currentOrders = 0
  let previousOrders = 0
  for (const o of data.orders) {
    const t = new Date(o.createdAt)
    const ms = t.getTime()
    if (ms >= startMs) {
      currentOrders++
      if (o.intent === "BUY") weeklyOrders[t.getDay()].purchases++
      else weeklyOrders[t.getDay()].bookings++
      const entry = byProduct.get(o.productId) ?? { name: o.productName || "منتج محذوف", value: 0 }
      entry.value++
      byProduct.set(o.productId, entry)
    } else if (ms >= prevStartMs) {
      previousOrders++
    }
  }

  const productTypes: ProductTypesData[] = [...byProduct.values()]
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)

  return {
    weeklyUsers,
    weeklyOrders,
    productTypes,
    userGrowth: growth(currentUsers, previousUsers),
    orderGrowth: growth(currentOrders, previousOrders),
  }
}

/** الأرقام الإجمالية + توزيع التقييمات — كلها count queries */
export async function fetchDashboardStats(): Promise<DashboardStatistics> {
  const reviewsCol = collection(db, "reviews")
  const [totalUsers, totalOrders, ...ratingCounts] = await Promise.all([
    countUsers(),
    countOrders(),
    ...[1, 2, 3, 4, 5].map((r) =>
      getCountFromServer(query(reviewsCol, where("rating", "==", r))).then((s) => s.data().count)
    ),
  ])

  const ratingDistribution: RatingDistribution = {
    1: ratingCounts[0],
    2: ratingCounts[1],
    3: ratingCounts[2],
    4: ratingCounts[3],
    5: ratingCounts[4],
  }
  const totalReviews = ratingCounts.reduce((a, b) => a + b, 0)
  const sum = ratingCounts.reduce((acc, c, i) => acc + c * (i + 1), 0)
  const averageRating = totalReviews > 0 ? Number((sum / totalReviews).toFixed(1)) : 0

  return { totalUsers, totalOrders, averageRating, totalReviews, ratingDistribution }
}

export const dashboardService = {
  getStats: fetchDashboardStats,
  getActivity: fetchActivity,
}
