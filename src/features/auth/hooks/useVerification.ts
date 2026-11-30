import { useState } from "react";
import { toast } from "sonner";
import { useModalStore } from "@/store/useModalStore";
import { auth } from "@/lib/firebase";
import { authErrorMessage } from "@/lib/auth/actions";

export const useVerification = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setView } = useModalStore();

  /** بعد ما المستخدم يفتح الرابط من بريده — نحدّث حالته ونكمل */
  const checkVerified = async () => {
    setIsLoading(true);
    setError(null);

    try {
      await auth.currentUser?.reload();

      if (auth.currentUser && !auth.currentUser.emailVerified) {
        setError("لم يتم تأكيد البريد بعد، افتح الرابط المرسل إلى بريدك ثم حاول مرة أخرى");
        return false;
      }

      toast.success("تم تفعيل الحساب بنجاح");
      setView("VERIFICATION_SUCCESS");
      return true;
    } catch (err) {
      setError(authErrorMessage(err));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    checkVerified,
    isLoading,
    error,
    setError,
  };
};
