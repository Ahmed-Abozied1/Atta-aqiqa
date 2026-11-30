import { csvCell } from '@/lib/export'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { ROLE_LABELS } from '../constants/accounts.constants'
import { AccountsFilters, User } from '../types/accounts.types'

export const formatUserDate = (dateString: string): string => {
  return format(new Date(dateString), 'dd/MM/yyyy', { locale: ar })
}

export const getRoleLabel = (role: string): string => {
  return ROLE_LABELS[role as keyof typeof ROLE_LABELS] || role
}

export const filterUsers = (users: User[], filters: AccountsFilters): User[] => {
  let filtered = [...users]

  // العملاء = USER | فريق العمل = ADMIN + STAFF
  filtered = filtered.filter(user =>
    filters.role === 'team' ? user.role === 'ADMIN' || user.role === 'STAFF' : user.role === 'USER'
  )

  const term = filters.searchTerm.trim().toLowerCase()
  if (term) {
    filtered = filtered.filter(user =>
      (user.name || '').toLowerCase().includes(term) ||
      (user.email || '').toLowerCase().includes(term) ||
      (user.phone || '').includes(term)
    )
  }

  if (filters.status && filters.status !== 'all') {
    const isActive = filters.status === 'active'
    filtered = filtered.filter(user => (user.isActive !== false) === isActive)
  }

  if (filters.sortBy === 'name') {
    filtered.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'))
  } else if (filters.sortBy === 'oldest') {
    filtered.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  } else {
    filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  return filtered
}

export const prepareUsersExportData = (users: User[]) => {
  return users.map(user => ({
    'الاسم': user.name,
    'البريد الإلكتروني': user.email,
    'رقم الهاتف': user.phone || '-',
    'الحالة': user.isActive !== false ? 'نشط' : 'غير نشط',
    'الدور': getRoleLabel(user.role),
    'تاريخ التسجيل': formatUserDate(user.createdAt),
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