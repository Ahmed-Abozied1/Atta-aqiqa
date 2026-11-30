import { toast } from "sonner";
import { useModalStore } from "@/store/useModalStore";
import { requestPasswordReset, authErrorMessage } from "@/lib/auth/actions";

// role محفوظ للتوافق — Firebase بيبعت لينك إعادة تعيين واحد للكل
export const useForgotPassword = (_role: "ADMIN" | "USER") => {
  const { close } = useModalStore();

  const handleForgotPassword = async (
    email: string,
    resetForm: () => void
  ) => {
    try {
      await requestPasswordReset(email);
    } catch (err) {
      toast.error(authErrorMessage(err));
      return;
    }

    toast.success("تم إرسال رابط إعادة تعيين كلمة المرور، تفقد بريدك");
    resetForm();
    close();
  };

  return { handleForgotPassword };
};
