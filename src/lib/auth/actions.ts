import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail,
  confirmPasswordReset, updateProfile, updatePassword, signOut as fbSignOut,
  reauthenticateWithCredential, EmailAuthProvider, setPersistence,
  browserLocalPersistence, browserSessionPersistence,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { auth } from "@/lib/firebase";
import { ensureUserDoc, getUserDoc } from "@/lib/db/users";

const ORIGIN = typeof window !== "undefined" ? window.location.origin : "https://www.ataa-aqiqa.com";

/** رسائل أخطاء Firebase بالعربي */
export function authErrorMessage(err: unknown): string {
  const code = err instanceof FirebaseError ? err.code : "";
  const map: Record<string, string> = {
    "auth/invalid-credential": "الإيميل أو كلمة المرور غلط",
    "auth/wrong-password": "الإيميل أو كلمة المرور غلط",
    "auth/user-not-found": "الإيميل أو كلمة المرور غلط",
    "auth/invalid-email": "الإيميل مش صحيح",
    "auth/email-already-in-use": "الإيميل ده مسجّل قبل كده",
    "auth/weak-password": "كلمة المرور ضعيفة — 8 حروف على الأقل",
    "auth/password-does-not-meet-requirements": "كلمة المرور لازم تكون 8 حروف على الأقل",
    "auth/too-many-requests": "محاولات كتير، استنى شوية وجرّب تاني",
    "auth/popup-closed-by-user": "اتقفلت نافذة جوجل قبل ما تكمل",
    "auth/network-request-failed": "مشكلة في الاتصال بالإنترنت",
    "auth/expired-action-code": "اللينك انتهت صلاحيته، اطلب لينك جديد",
    "auth/invalid-action-code": "اللينك مش صالح أو اتستخدم قبل كده",
    "auth/requires-recent-login": "سجّل خروج وادخل تاني وبعدين جرّب",
    "account-disabled": "الحساب ده موقوف، تواصل مع الإدارة",
  };
  return map[code] || (err instanceof Error && map[err.message]) || "حصل خطأ، حاول مرة تانية";
}

async function assertActive(uid: string) {
  const doc = await getUserDoc(uid);
  if (doc && doc.isActive === false) {
    await fbSignOut(auth);
    throw new Error("account-disabled");
  }
  return doc;
}

export async function signInEmail(email: string, password: string, rememberMe = true) {
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const doc = (await assertActive(cred.user.uid)) ?? (await ensureUserDoc(cred.user));
  return { user: cred.user, profile: doc };
}

export async function signUpEmail(input: { email: string; password: string; name: string; phone?: string | null }) {
  const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  await updateProfile(cred.user, { displayName: input.name });
  const profile = await ensureUserDoc(cred.user, { name: input.name, phone: input.phone ?? null });
  await sendEmailVerification(cred.user, { url: `${ORIGIN}/` }).catch(() => {});
  return { user: cred.user, profile };
}

export async function signInGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  await ensureUserDoc(cred.user);
  const profile = await assertActive(cred.user.uid);
  return { user: cred.user, profile };
}

export async function resendVerificationEmail() {
  if (auth.currentUser) await sendEmailVerification(auth.currentUser, { url: `${ORIGIN}/` });
}

/** بيبعت لينك على الإيميل — اللينك بيفتح /admin/reset-password?oobCode=... */
export async function requestPasswordReset(email: string) {
  await sendPasswordResetEmail(auth, email.trim(), { url: `${ORIGIN}/admin/login` });
}

export async function resetPassword(oobCode: string, newPassword: string) {
  await confirmPasswordReset(auth, oobCode, newPassword);
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const u = auth.currentUser;
  if (!u?.email) throw new Error("auth/requires-recent-login");
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, currentPassword));
  await updatePassword(u, newPassword);
}

export async function signOut() {
  await fbSignOut(auth);
}
