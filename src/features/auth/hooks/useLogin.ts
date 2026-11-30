import { useRouter } from "next/navigation";
import { useModalStore } from "@/store/useModalStore";
import { LoginFormData } from "../schemas/login.schema";
import { toast } from "sonner";
import { UserRole } from "../types";
import { signInEmail, signOut, authErrorMessage } from "@/lib/auth/actions";
import { canAccessDashboard } from "@/lib/roles";
import { getRedirectPath } from "../utils/redirectByRole";

export const useLogin = (role: UserRole) => {
  const router = useRouter();
  const { setView, close } = useModalStore();

  const handleLogin = async (values: LoginFormData) => {
    try {
      const { profile } = await signInEmail(
        values.email,
        values.password,
        !!values.rememberMe
      );

      // صفحة دخول لوحة التحكم: لازم يكون أدمن أو موظف
      if (role === "ADMIN" && !canAccessDashboard(profile?.role)) {
        await signOut();
        toast.error("ليس لديك صلاحية الوصول إلى لوحة التحكم");
        return;
      }

      toast.success("تم تسجيل الدخول بنجاح");
      if (role === "USER") close();
      router.push(getRedirectPath(profile?.role));
    } catch (err) {
      toast.error(authErrorMessage(err));
    }
  };

  return {
    handleLogin,
    setView,
    router,
  };
};
