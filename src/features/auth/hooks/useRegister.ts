import { useState } from "react";
import { useModalStore } from "@/store/useModalStore";
import { RegisterFormData } from "../schemas/register.schema";
import { toast } from "sonner";
import { completeRegistration } from "@/lib/pixel";
import { signUpEmail, authErrorMessage } from "@/lib/auth/actions";

export const useRegister = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { setView, setData } = useModalStore();

  const registerUser = async (data: RegisterFormData) => {
    setIsLoading(true);

    try {
      const phoneString = `${data.phone.country}${data.phone.number}`;

      await signUpEmail({
        email: data.email,
        password: data.password,
        name: data.name,
        phone: phoneString,
      });

      completeRegistration();
      setData({ email: data.email });
      setView("OTP_VERIFICATION");
      toast.success("تم إنشاء الحساب بنجاح، يرجى التحقق من بريدك");
    } catch (err) {
      toast.error(authErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return { registerUser, isLoading };
};
