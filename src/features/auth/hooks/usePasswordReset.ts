import { useState } from "react";
import { ResetPasswordFormData } from "../schemas/password.schema";
import { toast } from "sonner";
import { useModalStore } from "@/store/useModalStore";
import { resetPassword as confirmReset, authErrorMessage } from "@/lib/auth/actions";

export const usePasswordReset = (_role: 'ADMIN' | 'USER') => {
  const [isLoading, setIsLoading] = useState(false);
  const { open } = useModalStore();

  /** oobCode = الكود اللي جاي في لينك Firebase */
  const resetPassword = async (data: ResetPasswordFormData, oobCode: string) => {
    if (isLoading) return false;
    setIsLoading(true);
    try {
      await confirmReset(oobCode, data.password);
      open("PASSWORD_UPDATED_SUCCESS");
      return true;
    } catch (err) {
      toast.error(authErrorMessage(err));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { resetPassword, isLoading };
};
