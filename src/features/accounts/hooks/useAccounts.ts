import { useState, useEffect, useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { listUsers, setUserRole, setUserActive, createStaffAccount } from '@/lib/db/users'
import { AccountsFilters, User, UserRole } from '../types/accounts.types'
import { ITEMS_PER_PAGE } from '../constants/accounts.constants'
import { filterUsers } from '../utils/accounts.utils'

const initialFilters: AccountsFilters = {
  searchTerm: '',
  role: 'customers',
  status: 'all',
  sortBy: 'newest',
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(handler)
  }, [value, delay])
  return debouncedValue
}

function firebaseErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? ''
  if (code === 'auth/email-already-in-use') return 'البريد الإلكتروني مستخدم بالفعل'
  if (code === 'auth/invalid-email') return 'البريد الإلكتروني غير صحيح'
  if (code === 'auth/weak-password') return 'كلمة المرور ضعيفة (6 حروف على الأقل)'
  if (code === 'permission-denied') return 'مش مسموحلك تعمل العملية دي'
  return 'حدث خطأ، حاول مرة أخرى'
}

export interface NewTeamMember {
  name: string
  email: string
  password: string
  phone?: string | null
  role: UserRole
}

export function useAccounts() {
  // كل المستخدمين بيتحمّلوا مرة واحدة والفلترة/الصفحات على الجهاز
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [filters, setFilters] = useState<AccountsFilters>(initialFilters)
  const [busyId, setBusyId] = useState<string | null>(null)

  const debouncedSearch = useDebounce(filters.searchTerm, 300)

  const fetchUsers = useCallback(async () => {
    setIsLoading(true)
    try {
      const docs = await listUsers()
      setUsers(docs.map((u) => ({ ...u, isActive: u.isActive !== false })))
    } catch {
      setUsers([])
      toast.error('حدث خطأ في تحميل الحسابات')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const allUsers = useMemo(
    () => filterUsers(users, { ...filters, searchTerm: debouncedSearch }),
    [users, filters, debouncedSearch]
  )

  const totalPages = Math.max(1, Math.ceil(allUsers.length / ITEMS_PER_PAGE))

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages)
  }, [currentPage, totalPages])

  const pageUsers = useMemo(
    () => allUsers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [allUsers, currentPage]
  )

  const patchLocal = (id: string, patch: Partial<User>) =>
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)))

  const changeRole = useCallback(async (id: string, role: UserRole) => {
    setBusyId(id)
    try {
      await setUserRole(id, role)
      patchLocal(id, { role })
      toast.success('تم تغيير الدور')
    } catch (err) {
      toast.error(firebaseErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }, [])

  // حذف حساب Firebase Auth مش ممكن من المتصفح — بدله بنوقف الحساب (isActive = false)
  const toggleActive = useCallback(async (id: string, isActive: boolean) => {
    setBusyId(id)
    try {
      await setUserActive(id, isActive)
      patchLocal(id, { isActive })
      toast.success(isActive ? 'تم تفعيل الحساب' : 'تم إيقاف الحساب')
    } catch (err) {
      toast.error(firebaseErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }, [])

  const addTeamMember = useCallback(
    async (input: NewTeamMember) => {
      try {
        await createStaffAccount(input)
        toast.success('تم إنشاء الحساب')
        await fetchUsers()
        return true
      } catch (err) {
        toast.error(firebaseErrorMessage(err))
        return false
      }
    },
    [fetchUsers]
  )

  const handleSelectAll = useCallback((checked: boolean) => {
    setSelectedRows(checked ? pageUsers.map(user => user.id) : [])
  }, [pageUsers])

  const handleSelectRow = useCallback((id: string, checked: boolean) => {
    setSelectedRows(prev =>
      checked ? [...prev, id] : prev.filter(rowId => rowId !== id)
    )
  }, [])

  const resetFilters = useCallback(() => {
    setFilters(prev => ({ ...initialFilters, role: prev.role }))
    setCurrentPage(1)
  }, [])

  const updateFilter = useCallback(<K extends keyof AccountsFilters>(
    key: K,
    value: AccountsFilters[K]
  ) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setCurrentPage(1)
    if (key === 'role') setSelectedRows([])
  }, [])

  return {
    users: pageUsers,
    allUsers,
    isLoading,
    selectedRows,
    currentPage,
    totalPages,
    filters,
    itemsPerPage: ITEMS_PER_PAGE,
    busyId,
    handleSelectAll,
    handleSelectRow,
    resetFilters,
    updateFilter,
    setCurrentPage,
    changeRole,
    toggleActive,
    addTeamMember,
    refetch: fetchUsers
  }
}
