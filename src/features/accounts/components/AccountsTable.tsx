"use client";

import { useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { User, UserRole } from "../types/accounts.types";
import { formatUserDate, getRoleLabel } from "../utils/accounts.utils";
import { ROLE_LABELS } from "../constants/accounts.constants";
import { useAuth } from "@/lib/auth/AuthProvider";

function RoleSelect({
  user,
  disabled,
  onChange,
}: {
  user: User;
  disabled: boolean;
  onChange: (role: UserRole) => void;
}) {
  return (
    <select
      value={user.role}
      disabled={disabled}
      onChange={(e) => {
        const role = e.target.value as UserRole;
        if (role === user.role) return;
        if (confirm(`تغيير دور «${user.name}» إلى «${getRoleLabel(role)}»؟`)) onChange(role);
        else e.target.value = user.role;
      }}
      className="h-9 rounded-full border border-border bg-primary/10 text-primary text-xs font-bold px-3 disabled:opacity-50 cursor-pointer"
      aria-label="الدور"
    >
      {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
        <option key={r} value={r}>
          {ROLE_LABELS[r]}
        </option>
      ))}
    </select>
  );
}

function ActiveToggle({
  user,
  disabled,
  onToggle,
}: {
  user: User;
  disabled: boolean;
  onToggle: (isActive: boolean) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        const next = !user.isActive;
        const msg = next
          ? `تفعيل حساب «${user.name}»؟`
          : `إيقاف حساب «${user.name}»؟\nمش هيقدر يستخدم الحساب لحد ما تفعّله تاني (حذف الحسابات نهائياً مش متاح من لوحة التحكم).`;
        if (confirm(msg)) onToggle(next);
      }}
      className={cn(
        "h-9 px-3 rounded-lg border text-xs font-bold disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap",
        user.isActive
          ? "border-red-200 text-red-500 hover:bg-red-50"
          : "border-success/40 text-success hover:bg-success/10"
      )}
    >
      {user.isActive ? "إيقاف الحساب" : "تفعيل"}
    </button>
  );
}

interface AccountsTableProps {
  users: User[];
  selectedRows: string[];
  currentPage: number;
  itemsPerPage: number;
  isTeam?: boolean;
  busyId?: string | null;
  onSelectAll: (checked: boolean) => void;
  onSelectRow: (id: string, checked: boolean) => void;
  onChangeRole?: (id: string, role: UserRole) => void;
  onToggleActive?: (id: string, isActive: boolean) => void;
}

export function AccountsTable({
  users,
  selectedRows,
  currentPage,
  itemsPerPage,
  isTeam = false,
  busyId,
  onSelectAll,
  onSelectRow,
  onChangeRole,
  onToggleActive,
}: AccountsTableProps) {
  const { user: me } = useAuth();
  // الأدمن ما يغيرش دوره أو يوقف حسابه بنفسه (عشان ما يقفلش على نفسه)
  void isTeam;
  const isLocked = (u: User) => u.id === me?.id || busyId === u.id;

  const handleSelectAll = useCallback(
    (checked: boolean | string) => {
      onSelectAll(checked === true);
    },
    [onSelectAll]
  );

  const handleSelectRow = useCallback(
    (id: string) => (checked: boolean | string) => {
      onSelectRow(id, checked === true);
    },
    [onSelectRow]
  );

  const allSelected =
    users.length > 0 && selectedRows.length === users.length;
  const someSelected =
    selectedRows.length > 0 && selectedRows.length < users.length;

  return (
    <div className="w-full" dir="rtl">
      <div className="overflow-x-auto w-full">
        <Table className="min-w-max hidden md:table">
          <TableHeader className="bg-card">
            <TableRow className="border-none hover:bg-transparent">
              <TableHead className="flex items-center gap-3 pr-6! py-4.75! text-right">
                <Checkbox
                  checked={
                    allSelected ? true : someSelected ? "indeterminate" : false
                  }
                  onCheckedChange={handleSelectAll}
                  className="bg-bg! data-[state=checked]:bg-secondary! data-[state=checked]:border-secondary! data-[state=checked]:text-bg! w-4 h-4!"
                />
                <span className="text-secondary heading-6-bold">#</span>
              </TableHead>
              <TableHead className="py-4.75 text-title text-center font-bold">
                الاسم
              </TableHead>
              <TableHead className="py-4.75 text-title text-center font-bold">
                البريد الإلكتروني
              </TableHead>
              <TableHead className="py-4.75 text-title text-center font-bold">
                رقم الهاتف
              </TableHead>
              <TableHead className="py-4.75 text-title text-center font-bold">
                الدور
              </TableHead>
              <TableHead className="py-4.75 text-title text-center font-bold">
                الحالة
              </TableHead>
              <TableHead className="py-4.75 text-title text-center font-bold">
                تاريخ التسجيل
              </TableHead>
              <TableHead className="py-4.75 text-title text-center font-bold">
                الإجراءات
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {users.map((user, index) => (
              <TableRow
                key={user.id}
                className="border-b border-border h-16! text-paragraph! text-medium-normal text-center"
              >
                <TableCell className="pr-6!">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={selectedRows.includes(user.id)}
                      onCheckedChange={handleSelectRow(user.id)}
                      className="bg-bg! data-[state=checked]:bg-secondary! data-[state=checked]:border-secondary! data-[state=checked]:text-bg! w-4! h-4!"
                    />
                    <span className="text-regular-normal text-title">
                      {index + 1 + (currentPage - 1) * itemsPerPage}
                    </span>
                  </div>
                </TableCell>

                <TableCell>{user.name}</TableCell>
                <TableCell className="ltr">{user.email}</TableCell>
                <TableCell>{user.phone || "-"}</TableCell>
                <TableCell>
                  <RoleSelect
                    user={user}
                    disabled={isLocked(user) || !onChangeRole}
                    onChange={(role) => onChangeRole?.(user.id, role)}
                  />
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "px-4 py-2 rounded-full text-xs font-bold min-h-10 flex items-center justify-center w-fit mx-auto",
                      user.isActive
                        ? "bg-success/10 text-success"
                        : "bg-error/10 text-error"
                    )}
                  >
                    {user.isActive ? "نشط" : "غير نشط"}
                  </span>
                </TableCell>
                <TableCell>{formatUserDate(user.createdAt)}</TableCell>
                <TableCell>
                  <ActiveToggle
                    user={user}
                    disabled={isLocked(user) || !onToggleActive}
                    onToggle={(v) => onToggleActive?.(user.id, v)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="md:hidden mt-4">
        <div className="flex items-center bg-card py-4 px-2 rounded-xl">
          <div className="flex items-center">
            <Checkbox />
            <span className="text-secondary heading-6-bold block w-8 text-center">
              #
            </span>
          </div>
          <span className="text-title text-regular-bold mr-2">الاسم</span>
        </div>

        {users.map((user, index) => (
          <div key={user.id} className="border-b border-border px-2">
            <div className="flex items-center justify-between py-2 h-14">
              <div className="flex items-center">
                <Checkbox
                  checked={selectedRows.includes(user.id)}
                  onCheckedChange={(c) => onSelectRow(user.id, !!c)}
                />
                <span className="text-title w-8 block text-center">
                  {index + 1 + (currentPage - 1) * itemsPerPage}
                </span>
                <span className="text-title mr-2">{user.name}</span>
              </div>
            </div>

            <div className="mr-16 pb-2 space-y-2">
              <div className="flex gap-2 items-center flex-wrap">
                <span className="text-small-bold text-title">
                  البريد الإلكتروني
                </span>
                <span className="text-small-normal text-paragraph">
                  {user.email}
                </span>
              </div>

              <div className="flex gap-2 items-center flex-wrap">
                <span className="text-small-bold text-title">
                  رقم الهاتف
                </span>
                <span className="text-small-normal text-paragraph">
                  {user.phone || "-"}
                </span>
              </div>

              <div className="flex gap-2 items-center flex-wrap">
                <span className="text-small-bold text-title">
                  الدور
                </span>
                <RoleSelect
                  user={user}
                  disabled={isLocked(user) || !onChangeRole}
                  onChange={(role) => onChangeRole?.(user.id, role)}
                />
              </div>

              <div className="flex gap-2 items-center flex-wrap">
                <span className="text-small-bold text-title">
                  الحالة
                </span>
                <span
                  className={cn(
                    "px-2 py-1.25 rounded-full text-small-bold h-8 block",
                    user.isActive
                      ? "bg-success/10 text-success"
                      : "bg-error/10 text-error"
                  )}
                >
                  {user.isActive ? "نشط" : "غير نشط"}
                </span>
              </div>

              <div className="flex gap-2 items-center flex-wrap">
                <span className="text-small-bold text-title">
                  تاريخ التسجيل
                </span>
                <span className="text-small-normal text-paragraph">
                  {formatUserDate(user.createdAt)}
                </span>
              </div>

              <div className="flex gap-2 items-center flex-wrap pb-2">
                <ActiveToggle
                  user={user}
                  disabled={isLocked(user) || !onToggleActive}
                  onToggle={(v) => onToggleActive?.(user.id, v)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}