import { updateProfile } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { updateMyProfile } from "@/lib/db/users";
import { changePassword as changePasswordAction, authErrorMessage } from "@/lib/auth/actions";
import { PasswordFormData } from "../types/profile.types";

type UpdateAccountPayload = {
  name: string;
  phone?: string;
};

function currentUser() {
  const u = auth.currentUser;
  if (!u) throw new Error("يجب تسجيل الدخول أولاً");
  return u;
}

/** بنحوّل أخطاء Firebase لرسائل عربي */
async function run<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw new Error(authErrorMessage(err));
  }
}

export const profileService = {
  async updateProfileImage(url: string | null) {
    const u = currentUser();
    await run(async () => {
      await updateMyProfile(u.uid, { image: url });
      // صورة Firebase Auth بتستخدم في التقييمات
      await updateProfile(u, { photoURL: url }).catch(() => {});
    });
  },

  async deleteProfileImage() {
    await this.updateProfileImage(null);
  },

  /** الاسم والموبايل بس — تغيير الإيميل غير متاح (مفيش سيرفر يحدّث users/{uid}.email) */
  async updateAccountInfo(data: UpdateAccountPayload) {
    const u = currentUser();
    await run(async () => {
      await updateMyProfile(u.uid, {
        name: data.name,
        ...(data.phone && { phone: data.phone }),
      });
      // الاسم في Firebase Auth بيتسجل مع الطلبات والتقييمات
      await updateProfile(u, { displayName: data.name }).catch(() => {});
    });
  },

  async changePassword(data: PasswordFormData) {
    await run(() => changePasswordAction(data.currentPassword, data.newPassword));
  },
};
