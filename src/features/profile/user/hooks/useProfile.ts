"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/AuthProvider";
import { profileService } from "../services/profile.service";

// بيانات المستخدم بتيجي من useAuth (users/{uid}) وبتتحدث لوحدها بعد أي تعديل
export const useProfile = () => {
  const { user, isLoading } = useAuth();
  const [isImageUpdating, setIsImageUpdating] = useState(false);

  const handleImageUpload = async (url: string) => {
    if (!user) return;
    setIsImageUpdating(true);
    try {
      await profileService.updateProfileImage(url);
      toast.success("تم تحديث الصورة بنجاح");
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ أثناء تحديث الصورة");
    } finally {
      setIsImageUpdating(false);
    }
  };

  const handleImageDelete = async () => {
    if (!user) return;
    setIsImageUpdating(true);
    try {
      await profileService.deleteProfileImage();
      toast.success("تم حذف الصورة بنجاح");
    } catch (error: any) {
      toast.error(error.message || "حدث خطأ أثناء حذف الصورة");
    } finally {
      setIsImageUpdating(false);
    }
  };

  return {
    user,
    isLoading,
    isImageUpdating,
    handleImageUpload,
    handleImageDelete,
  };
};
