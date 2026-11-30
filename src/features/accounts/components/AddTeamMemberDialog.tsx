"use client"

import { useState } from "react"
import { UserPlus } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AppButton } from "@/components/common/AppButton"
import type { NewTeamMember } from "../hooks/useAccounts"

const emptyForm: NewTeamMember = { name: "", email: "", password: "", phone: "", role: "STAFF" }

export function AddTeamMemberDialog({ onSubmit }: { onSubmit: (input: NewTeamMember) => Promise<boolean> }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<NewTeamMember>(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const set = <K extends keyof NewTeamMember>(k: K, v: NewTeamMember[K]) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!form.name.trim() || !form.email.trim()) return setError("الاسم والبريد مطلوبين")
    if (form.password.length < 6) return setError("كلمة المرور 6 حروف على الأقل")
    setSubmitting(true)
    const ok = await onSubmit({ ...form, name: form.name.trim(), phone: form.phone?.trim() || null })
    setSubmitting(false)
    if (ok) {
      setForm(emptyForm)
      setOpen(false)
    }
  }

  return (
    <>
      <AppButton onClick={() => setOpen(true)} className="gap-2 h-10 md:h-14 px-3! md:px-6!">
        <UserPlus className="size-4 md:size-5" />
        <span>إضافة عضو</span>
      </AppButton>

      <Dialog open={open} onOpenChange={(v) => !submitting && setOpen(v)}>
        <DialogContent dir="rtl" className="max-w-md rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-title text-right">إضافة عضو لفريق العمل</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tm-name">الاسم</Label>
              <Input id="tm-name" value={form.name} onChange={(e) => set("name", e.target.value)} className="h-11" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-email">البريد الإلكتروني</Label>
              <Input id="tm-email" type="email" dir="ltr" value={form.email} onChange={(e) => set("email", e.target.value)} className="h-11" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-password">كلمة المرور</Label>
              <Input id="tm-password" type="text" dir="ltr" autoComplete="new-password" value={form.password} onChange={(e) => set("password", e.target.value)} className="h-11" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-phone">رقم الهاتف (اختياري)</Label>
              <Input id="tm-phone" type="tel" dir="ltr" value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} className="h-11" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-role">الدور</Label>
              <select
                id="tm-role"
                value={form.role}
                onChange={(e) => set("role", e.target.value as NewTeamMember["role"])}
                className="w-full h-11 rounded-md border border-border px-3 text-sm bg-bg"
              >
                <option value="STAFF">موظف طلبات</option>
                <option value="ADMIN">أدمن</option>
              </select>
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <DialogFooter className="flex flex-row-reverse gap-2 pt-2">
              <AppButton type="submit" isLoading={submitting} className="flex-1">
                إنشاء الحساب
              </AppButton>
              <Button type="button" variant="outline" className="flex-1" disabled={submitting} onClick={() => setOpen(false)}>
                إلغاء
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
