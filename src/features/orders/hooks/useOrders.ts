import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { doc, getDocFromServer } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  subscribeOrders,
  updateOrderStatus as dbUpdateOrderStatus,
  setOrderArchived,
  deleteOrder as dbDeleteOrder,
} from '@/lib/db/orders';
import type { OrderDoc, OrderStatus } from '@/lib/db/types';
import { Order, OrdersFilters } from '../types/orders.types';
import { ITEMS_PER_PAGE } from '../constants';
import { filterOrders, mapOrderDoc } from '../utils/orders.utils';

/** أقصى عدد طلبات بنسمع عليه لحظياً (كل طلب = قراءة واحدة من الحد المجاني) */
const MAX_LIVE_ORDERS = 300;

const initialFilters: OrdersFilters = {
  searchTerm: '',
  status: 'all',
  orderType: 'all',
  bookingType: 'all',
  scope: 'all',
  sortBy: 'newest',
};

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

// AudioContext واحد بس — الموبايل بيحدد عدد محدود، وعمل واحد جديد كل مرة كان بيعلّق الصوت
let audioCtx: AudioContext | null = null;

function playChime() {
  try {
    audioCtx ??= new AudioContext();
    const ctx = audioCtx;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const notes = [880, 1100];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.4, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.4);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.4);
    });
  } catch {}
}

const INTENT_AR: Record<string, string> = {
  AQEEQA: "عقيقة",
  ADHIYA: "أضحية",
  NAZR: "نذر",
  SADAKA: "صدقة",
  KAFFARA: "كفارة",
  BUY: "شراء",
};

/**
 * إشعار نظام للطلب الجديد — بيظهر لما الصفحة مش قدام الموظف (تاب في الخلفية / الشاشة مقفولة)
 * مفيش سيرفر يبعت Push، فالصفحة نفسها هي اللي بتعرض الإشعار عن طريق الـ service worker
 */
async function showOrderNotification(order: OrderDoc) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  if (document.visibilityState === "visible") return;

  const intentAr = INTENT_AR[order.intent] ?? order.intent;
  const qtyPart = order.quantity > 1 ? ` ×${order.quantity}` : "";
  const title = `طلب ${intentAr} #${order.orderNumber}`;
  const options = {
    body: `${order.productName}${qtyPart} — ${order.beneficiaryName}\n📞 ${order.phone}`,
    // Android مش بيعرض أيقونات SVG في الإشعارات — لازم PNG
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
    tag: `order-${order.id}`,
    renotify: true,
    vibrate: [200, 100, 200, 100, 300],
    requireInteraction: true,
    data: { url: "/admin/orders" },
    dir: "rtl",
    lang: "ar",
  } as NotificationOptions;

  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) {
      await reg.showNotification(title, options);
      return;
    }
  } catch {}
  try {
    // احتياطي لو مفيش service worker (الديسكتوب بيقبل new Notification)
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {}
}

export function useOrders(archived = false) {
  const [allOrders, setAllOrders] = useState<Order[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<OrdersFilters>(initialFilters);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [subscriptionKey, setSubscriptionKey] = useState(0);
  // أكبر رقم طلب شفناه — عشان ما نعتبرش طلب قديم دخل القائمة (بعد أرشفة/تعديل) طلب جديد
  const maxOrderNumberRef = useRef(0);
  const baselineReadyRef = useRef(false);
  const debouncedSearch = useDebounce(filters.searchTerm, 300);

  // اشتراك لحظي واحد (onSnapshot) بدل الـ polling — الطلبات الجديدة بتظهر لوحدها
  useEffect(() => {
    setIsLoading(true);
    // نقطة البداية = آخر رقم طلب في العداد وقت فتح الصفحة (من السيرفر مش الكاش)
    // كده الإشعارات تشتغل حتى لو قائمة الطلبات فاضية (كل الطلبات متأرشفة)
    if (!archived) {
      getDocFromServer(doc(db, 'counters', 'orders'))
        .then((snap) => {
          const last = (snap.data()?.last as number) ?? 0;
          maxOrderNumberRef.current = Math.max(maxOrderNumberRef.current, last);
          baselineReadyRef.current = true;
        })
        .catch(() => {});
    }
    const unsubscribe = subscribeOrders(
      { archived, status: 'all', max: MAX_LIVE_ORDERS },
      (docs, added, isFirst) => {
        setAllOrders(docs.map(mapOrderDoc));
        setIsLoading(false);

        const prevMax = maxOrderNumberRef.current;
        const currentMax = docs.reduce((m, o) => Math.max(m, o.orderNumber || 0), 0);
        maxOrderNumberRef.current = Math.max(prevMax, currentMax);

        // لو العداد لسه ما اتقراش وprevMax = 0 (أول snapshot من كاش فاضي) — مش طلبات جديدة فعلاً
        if (isFirst || archived || (prevMax === 0 && !baselineReadyRef.current)) return;

        const fresh = added
          .filter((o) => o.orderNumber > prevMax && o.status === 'PENDING')
          .sort((a, b) => a.orderNumber - b.orderNumber);
        if (fresh.length === 0) return;

        playChime();
        if (fresh.length > 3) {
          toast.success(`وصل ${fresh.length} طلبات جديدة!`, { duration: 8000 });
        } else {
          fresh.forEach((o) =>
            toast.success(`طلب جديد #${o.orderNumber} — ${o.beneficiaryName}`, { duration: 8000 })
          );
        }
        fresh.slice(-5).forEach((o) => {
          showOrderNotification(o);
        });
      },
      (err) => {
        console.error('orders subscription failed:', err);
        setIsLoading(false);
        setAllOrders((prev) => prev ?? []);
        toast.error('حدث خطأ في تحميل الطلبات');
      }
    );
    return unsubscribe;
  }, [archived, subscriptionKey]);

  // المتصفح مش بيسمح بالصوت غير بعد أول لمسة — نفك قفل الصوت عند أول تفاعل
  useEffect(() => {
    const unlock = () => {
      try {
        audioCtx ??= new AudioContext();
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      } catch {}
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const effectiveFilters = useMemo(
    () => ({ ...filters, searchTerm: debouncedSearch }),
    [filters, debouncedSearch]
  );

  const filteredOrders = useMemo(
    () => filterOrders(allOrders ?? [], effectiveFilters),
    [allOrders, effectiveFilters]
  );

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ITEMS_PER_PAGE));

  // لو القائمة قصرت (أرشفة/حذف) والصفحة الحالية بقت فاضية نرجع لآخر صفحة
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const orders = useMemo(
    () => filteredOrders.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filteredOrders, currentPage]
  );

  // التحديثات بتظهر فوراً (Firestore بيطبق الكتابة محلياً قبل السيرفر) — مش محتاجين optimistic يدوي
  const archiveOrder = useCallback(async (id: string) => {
    setLoadingId(id);
    try {
      await setOrderArchived(id, true);
      toast.success('تم أرشفة الطلب');
    } catch {
      toast.error('فشل أرشفة الطلب');
    } finally {
      setLoadingId(null);
    }
  }, []);

  const deleteOrder = useCallback(async (id: string) => {
    setLoadingId(id);
    try {
      await dbDeleteOrder(id);
      toast.success('تم حذف الطلب نهائياً');
    } catch {
      toast.error('فشل حذف الطلب');
    } finally {
      setLoadingId(null);
    }
  }, []);

  const updateOrderStatus = useCallback(async (id: string, status: string) => {
    setLoadingId(id);
    try {
      await dbUpdateOrderStatus(id, status as OrderStatus);
      toast.success('تم تحديث حالة الطلب');
    } catch {
      toast.error('فشل تحديث حالة الطلب');
    } finally {
      setLoadingId(null);
    }
  }, []);

  // التصدير من نفس القائمة المحمّلة (بدون قراءات إضافية)
  const fetchAllForExport = useCallback(async (): Promise<Order[]> => {
    return filterOrders(allOrders ?? [], filters);
  }, [allOrders, filters]);

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectedRows(checked ? orders.map((order) => order.id) : []);
    },
    [orders]
  );

  const handleSelectRow = useCallback((id: string, checked: boolean) => {
    setSelectedRows((prev) =>
      checked ? [...prev, id] : prev.filter((rowId) => rowId !== id)
    );
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(initialFilters);
    setCurrentPage(1);
    toast.success('تم إعادة تعيين الفلاتر');
  }, []);

  const updateFilter = useCallback(<K extends keyof OrdersFilters>(key: K, value: OrdersFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }, []);

  // الاشتراك لحظي أصلاً — refetch بيعيد الاشتراك بس (مثلاً بعد خطأ في الصلاحيات)
  const refetch = useCallback(async () => {
    setSubscriptionKey((k) => k + 1);
  }, []);

  return {
    orders,
    isLoading,
    selectedRows,
    currentPage,
    totalPages,
    totalOrders: filteredOrders.length,
    filters,
    selectedOrder: null,
    itemsPerPage: ITEMS_PER_PAGE,
    handleSelectAll,
    handleSelectRow,
    resetFilters,
    updateFilter,
    setCurrentPage,
    refetch,
    fetchAllForExport,
    updateOrderStatus,
    archiveOrder,
    deleteOrder,
    loadingId,
  };
}
