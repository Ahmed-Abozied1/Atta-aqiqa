"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Tabs } from "@/components/ui/tabs";
import { ProfileSidebar } from "@/features/profile/user/components/ProfileSidebar";
import { ProfileTabsContent } from "@/features/profile/user/components/ProfileTabsContent";
import { AppBreadcrumb } from "@/components/common/AppBreadcrumb";
import { Loading } from "@/components/common/Loading";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useModalStore } from "@/store/useModalStore";

export default function Page() {
  const router = useRouter();
  const { firebaseUser, user, isLoading } = useAuth();
  const { open } = useModalStore();

  // حماية على الكلاينت: غير المسجّل يرجع للرئيسية ويفتح تسجيل الدخول، والأدمن/الموظف لبروفايل الداشبورد
  useEffect(() => {
    if (isLoading) return;
    if (!firebaseUser) {
      router.replace("/");
      open("AUTH");
    } else if (!user) {
      router.replace("/");
    } else if (user.role !== "USER") {
      router.replace("/admin/profile");
    }
  }, [isLoading, firebaseUser, user, router, open]);

  if (isLoading || !firebaseUser || !user || user.role !== "USER") {
    return <Loading />;
  }

  return (
    <main className="container py-10 bg-bg mt-20">
      <div className="block md:hidden mb-4">
        <AppBreadcrumb items={[{ label: "الرئيسية", href: "/" }, { label: "حسابي" }]} />
      </div>
      <div>
        <Tabs defaultValue="details" dir="rtl">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8">
            <ProfileSidebar name={user.name || "User"} />
            <ProfileTabsContent />
          </div>
        </Tabs>
      </div>
    </main>
  );
}
