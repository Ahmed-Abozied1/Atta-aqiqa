import { useState } from "react";
import { toast } from "sonner";
import { resendVerificationEmail, authErrorMessage } from "@/lib/auth/actions";

/** إعادة إرسال رابط تفعيل البريد (Firebase) */
export const useResendOTP = () => {
  const [isResending, setIsResending] = useState(false);

  const resendOTP = async () => {
    setIsResending(true);
    try {
      await resendVerificationEmail();
      toast.success("تم إرسال رابط التحقق بنجاح");
      return true;
    } catch (err) {
      toast.error(authErrorMessage(err));
      return false;
    } finally {
      setIsResending(false);
    }
  };

  return {
    resendOTP,
    isResending,
  };
};
