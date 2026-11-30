import type { UserRole } from "@/lib/db/types";

/** مسار التحويل بعد تسجيل الدخول حسب الدور */
export const getRedirectPath = (role?: UserRole | null, fallback = "/") => {
  if (role === "ADMIN") return "/admin";
  if (role === "STAFF") return "/admin/orders";
  return fallback;
};
