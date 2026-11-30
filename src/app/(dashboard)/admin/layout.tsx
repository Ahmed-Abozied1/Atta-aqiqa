"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { DashboardLayout } from "@/components/layout/Dashboard";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canAccessDashboard, isFullAdmin } from "@/lib/roles";

// الصفحات المسموحة لموظف الطلبات (STAFF)
const STAFF_PATHS = ["/admin/orders", "/admin/archive", "/admin/profile"];

function isStaffAllowed(pathname: string | null) {
  if (!pathname) return false;
  return STAFF_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

// الحماية على الجهاز (الموقع static) — الحماية الحقيقية للبيانات في firestore.rules
const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const { firebaseUser, user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const hasAccess = !!user && canAccessDashboard(user.role) && user.isActive !== false;
  const staffBlocked = hasAccess && !isFullAdmin(user.role) && !isStaffAllowed(pathname);

  useEffect(() => {
    if (isLoading) return;
    if (!firebaseUser) {
      router.replace("/admin/login");
    } else if (!hasAccess) {
      router.replace("/");
    } else if (staffBlocked) {
      router.replace("/admin/orders");
    }
  }, [isLoading, firebaseUser, hasAccess, staffBlocked, router]);

  if (isLoading || !user || !hasAccess || staffBlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return <DashboardLayout user={user}>{children}</DashboardLayout>;
};

export default AdminLayout;
