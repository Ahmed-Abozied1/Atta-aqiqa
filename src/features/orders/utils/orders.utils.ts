import { csvCell } from '@/lib/export'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import type { OrderDoc } from '@/lib/db/types'
import { Order, OrdersFilters } from '../types/orders.types'
import { INTENT_LABELS, STATUS_LABELS } from '../constants'

export const formatOrderDate = (dateString: string): string => {
  return format(new Date(dateString), 'dd/MM/yyyy HH:mm', { locale: ar })
}

export const getIntentLabel = (intent: string): string => {
  return INTENT_LABELS[intent] || intent
}

export const getStatusLabel = (status: string): string => {
  return STATUS_LABELS[status] || status
}

/** OrderDoc (مسطّح في Firestore) → شكل Order اللي الجداول متعودة عليه */
export const mapOrderDoc = (o: OrderDoc): Order => ({
  id: o.id,
  orderNumber: o.orderNumber,
  userId: o.userId ?? null,
  productId: o.productId,
  status: o.status as Order['status'],
  totalPrice: o.totalPrice ?? 0,
  quantity: o.quantity ?? 1,
  isArchived: !!o.isArchived,
  intent: o.intent as Order['intent'],
  beneficiaryName: o.beneficiaryName ?? '',
  phone: o.phone ?? '',
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
  product: {
    name: o.productName ?? '',
    imageUrl: o.productImage ?? null,
    location: o.productLocation ?? null,
  },
  user: {
    name: o.userName || o.beneficiaryName || '',
    email: o.userEmail ?? null,
    phone: o.phone ?? null,
  },
})

// أرقام عربي/فارسي → إنجليزي عشان البحث برقم الطلب أو التليفون يشتغل من كيبورد عربي
const normalizeDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))

/** كل الفلترة والترتيب على الجهاز (الطلبات جاية realtime من Firestore) */
export const filterOrders = (orders: Order[], filters: OrdersFilters): Order[] => {
  let filtered = [...orders]

  const term = normalizeDigits(filters.searchTerm.trim()).toLowerCase()
  if (term) {
    const digits = term.replace(/[^\d]/g, '')
    filtered = filtered.filter(order =>
      order.orderNumber.toString() === term.replace(/^#/, '') ||
      (digits.length >= 3 && normalizeDigits(order.phone).replace(/[^\d]/g, '').includes(digits)) ||
      order.beneficiaryName.toLowerCase().includes(term) ||
      order.user.name.toLowerCase().includes(term) ||
      (order.user.email ?? '').toLowerCase().includes(term) ||
      order.product.name.toLowerCase().includes(term)
    )
  }

  if (filters.status && filters.status !== 'all') {
    filtered = filtered.filter(order => order.status === filters.status)
  }

  // شراء = نية BUY، حجز = أي نية تانية
  if (filters.orderType === 'PURCHASE') {
    filtered = filtered.filter(order => order.intent === 'BUY')
  } else if (filters.orderType === 'BOOKING') {
    filtered = filtered.filter(order => order.intent !== 'BUY')
  }

  if (filters.bookingType && filters.bookingType !== 'all') {
    filtered = filtered.filter(order => order.intent === filters.bookingType)
  }

  if (filters.scope && filters.scope !== 'all') {
    filtered = filtered.filter(order => order.product.location === filters.scope)
  }

  if (filters.sortBy === 'oldest') {
    filtered.sort((a, b) => a.orderNumber - b.orderNumber)
  } else if (filters.sortBy === 'name') {
    filtered.sort((a, b) => a.beneficiaryName.localeCompare(b.beneficiaryName, 'ar'))
  } else {
    filtered.sort((a, b) => b.orderNumber - a.orderNumber)
  }

  return filtered
}

export const prepareOrdersExportData = (orders: Order[]) => {
  return orders.map(order => ({
    'رقم الطلب': order.orderNumber,
    'العميل': order.beneficiaryName || order.user.name,
    'رقم الهاتف': order.phone || '-',
    'المنتج': order.product.name,
    'النية': getIntentLabel(order.intent),
    'السعر': order.totalPrice,
    'الحالة': getStatusLabel(order.status),
    'تاريخ الطلب': formatOrderDate(order.createdAt),
  }))
}

export const convertToCSV = (data: Record<string, unknown>[]): string => {
  if (data.length === 0) return ''
  const headers = Object.keys(data[0])
  const csvRows = [
    headers.join(','),
    ...data.map(row =>
      headers.map(header => csvCell(row[header])).join(',')
    ),
  ]
  return csvRows.join('\n')
}

export const downloadCSV = (csv: string, filename: string): void => {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}