"use client";

import { useAuth } from "@/lib/auth/AuthProvider";
import type { UserDoc } from "@/lib/db/types";

/**
 * غلاف بسيط فوق useAuth عشان الكود القديم اللي بيستخدم useSession يفضل شغال
 * (البيانات بتتحدث لحظياً من Firestore فـ refetch مش محتاجة تعمل حاجة)
 */
export const useSession = () => {
  const { user, isLoading } = useAuth();
  const data: { user: UserDoc } | null = user ? { user } : null;

  return { data, isLoading, refetch: async () => {} };
};
