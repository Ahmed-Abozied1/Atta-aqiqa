// features/common/profile.service.ts — بيانات المستخدم الحالي (Firebase)
import { auth } from "@/lib/firebase";
import { updateMyProfile } from "@/lib/db/users";
import { changePassword as fbChangePassword, authErrorMessage } from "@/lib/auth/actions";

interface AccountFormData {
  name: string;
  email: string;
  phone?: string | null;
  image?: string | null;
}

interface PasswordFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export type AdminPasswordFormData = PasswordFormData;

const currentUid = () => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("يجب تسجيل الدخول أولاً");
  return uid;
};

export const profileService = {
  async updateAccountInfo(data: AccountFormData, currentEmail?: string) {
    if (currentEmail && data.email.trim().toLowerCase() !== currentEmail.toLowerCase()) {
      throw new Error("تغيير البريد الإلكتروني غير متاح حالياً");
    }

    const updates: { name: string; phone?: string | null; image?: string | null } = { name: data.name };
    if (data.phone !== undefined) updates.phone = data.phone || null;
    if (data.image !== undefined) updates.image = data.image || null;

    await updateMyProfile(currentUid(), updates);
  },

  async updateProfileImage(imageUrl: string) {
    await updateMyProfile(currentUid(), { image: imageUrl });
  },

  async deleteProfileImage() {
    await updateMyProfile(currentUid(), { image: null });
  },

  async changePassword(data: PasswordFormData) {
    try {
      await fbChangePassword(data.currentPassword, data.newPassword);
    } catch (err) {
      throw new Error(authErrorMessage(err));
    }
  },
};
