import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useModalStore } from "@/store/useModalStore";
import { signInGoogle, authErrorMessage } from "@/lib/auth/actions";
import { getRedirectPath } from "../utils/redirectByRole";

export const useSocialAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { close } = useModalStore();

  const signInWithGoogle = async () => {
    try {
      setIsLoading(true);
      const { profile } = await signInGoogle();
      toast.success("تم تسجيل الدخول بنجاح");
      close();
      router.push(getRedirectPath(profile?.role));
    } catch (error) {
      toast.error(authErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    signInWithGoogle,
    isLoading,
  };
};
