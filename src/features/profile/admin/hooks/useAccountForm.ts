// features/profile/admin/hooks/useAccountForm.ts
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useProfile } from "./useProfile";
import { profileService } from "@/features/common/profile.service";
import { adminAccountFormSchema } from "../validations/profile.validation";
import { AdminAccountFormData } from "../types/profile.types";

export const useAccountForm = () => {
  const { user } = useProfile();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<AdminAccountFormData>({
    resolver: zodResolver(adminAccountFormSchema),
    defaultValues: {
      name: user?.name || "",
      email: user?.email || "",
    },
  });

  useEffect(() => {
    if (user) {
      setValue("name", user.name || "");
      setValue("email", user.email || "");
    }
  }, [user, setValue]);

  const onSubmit = async (data: AdminAccountFormData) => {
    setIsLoading(true);
    try {
      // البريد الإلكتروني ثابت — بنعدّل الاسم بس
      await profileService.updateAccountInfo(
        { name: data.name, email: user?.email || data.email },
        user?.email
      );
      toast.success("تم تحديث البيانات بنجاح");
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ أثناء تحديث البيانات");
    } finally {
      setIsLoading(false);
    }
  };

  const onCancel = () => {
    reset({
      name: user?.name || "",
      email: user?.email || "",
    });
  };

  return {
    register,
    errors,
    isLoading,
    // تغيير البريد غير متاح مع Firebase حالياً، فالحقل للعرض فقط
    isEmailLocked: true,
    onSubmit: handleSubmit(onSubmit),
    onCancel,
  };
};
