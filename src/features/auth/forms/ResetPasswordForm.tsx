"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { FormPasswordInput } from "@/components/common/FormPasswordInput";
import { AppButton } from "@/components/common/AppButton";
import { useModalStore } from "@/store/useModalStore";
import { resetPasswordSchema, ResetPasswordFormData } from "../schemas/password.schema";
import { usePasswordReset } from "../hooks/usePasswordReset";

interface ResetPasswordFormProps {
  role: 'ADMIN' | 'USER';
  /** oobCode من لينك Firebase */
  token?: string;
}

export const ResetPasswordForm = ({ role, token: propsToken }: ResetPasswordFormProps) => {
  const { data, setView } = useModalStore();
  const router = useRouter();

  const activeToken = propsToken || data?.oobCode || data?.token;

  const { resetPassword, isLoading } = usePasswordReset(role);

  const { register, handleSubmit, formState: { errors } } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "" },
  });

  const onSubmit = async (formData: ResetPasswordFormData) => {
    if (isLoading) return;

    if (!activeToken) {
      return;
    }

    await resetPassword(formData, activeToken);
  };

  if (!activeToken) {
    return (
      <div className="space-y-6 w-full text-center">
        <p className="text-regular-normal md:text-large-normal text-paragraph">
          رابط إعادة التعيين غير صالح أو منتهي الصلاحية، يرجى طلب رابط جديد.
        </p>
        <AppButton
          type="button"
          className="w-full"
          onClick={() => {
            if (role === 'ADMIN') router.push("/admin/forgot-password");
            else setView('FORGOT_PASSWORD');
          }}
        >
          طلب رابط جديد
        </AppButton>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 w-full text-right">
      <FormPasswordInput
        name="password"
        label="كلمة المرور الجديدة"
        register={register}
        error={errors.password}
        placeholder="أدخل كلمة المرور الجديدة"
      />

      <AppButton
        type="submit"
        isLoading={isLoading}
        isDisabled={isLoading || !activeToken}
        className="w-full"
      >
        تحديث كلمة المرور
      </AppButton>
    </form>
  );
};
