import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc,
  query, orderBy, limit, serverTimestamp, getCountFromServer, where,
} from "firebase/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, updateProfile, signOut } from "firebase/auth";
import { db, firebaseConfig } from "@/lib/firebase";
import { fromSnap } from "./helpers";
import type { UserDoc, UserRole } from "./types";

const col = () => collection(db, "users");

export async function getUserDoc(uid: string): Promise<UserDoc | null> {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? fromSnap<UserDoc>(snap) : null;
}

/** بيتنادى بعد التسجيل أو أول دخول بجوجل — الدور دايماً USER (الـ rules بتمنع غير كده) */
export async function ensureUserDoc(u: { uid: string; email: string | null; displayName: string | null; photoURL: string | null }, extra: { name?: string; phone?: string | null } = {}) {
  const ref = doc(db, "users", u.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return fromSnap<UserDoc>(snap);
  await setDoc(ref, {
    name: extra.name || u.displayName || (u.email ?? "").split("@")[0],
    email: (u.email ?? "").toLowerCase(),
    phone: extra.phone ?? null,
    image: u.photoURL ?? null,
    role: "USER",
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return fromSnap<UserDoc>(await getDoc(ref));
}

/** المستخدم بيعدّل بياناته (الاسم/الموبايل/الصورة بس) */
export async function updateMyProfile(uid: string, data: { name?: string; phone?: string | null; image?: string | null }) {
  await updateDoc(doc(db, "users", uid), { ...data, updatedAt: serverTimestamp() });
}

// ===== للأدمن =====

export async function listUsers(): Promise<UserDoc[]> {
  const snap = await getDocs(query(col(), orderBy("createdAt", "desc"), limit(1000)));
  return snap.docs.map((d) => fromSnap<UserDoc>(d));
}

export async function setUserRole(uid: string, role: UserRole) {
  await updateDoc(doc(db, "users", uid), { role, updatedAt: serverTimestamp() });
}

export async function setUserActive(uid: string, isActive: boolean) {
  await updateDoc(doc(db, "users", uid), { isActive, updatedAt: serverTimestamp() });
}

export async function countUsers(role?: UserRole) {
  const q = role ? query(col(), where("role", "==", role)) : col();
  return (await getCountFromServer(q)).data().count;
}

/**
 * الأدمن يعمل حساب لموظف من غير ما يخرج من حسابه:
 * بنستخدم نسخة Firebase تانية مؤقتة عشان التسجيل الجديد ما يبدّلش جلسة الأدمن
 */
export async function createStaffAccount(input: { name: string; email: string; password: string; phone?: string | null; role: UserRole }) {
  const secondary = initializeApp(firebaseConfig, `create-${Date.now()}`);
  try {
    const secAuth = getAuth(secondary);
    const cred = await createUserWithEmailAndPassword(secAuth, input.email.trim(), input.password);
    await updateProfile(cred.user, { displayName: input.name });
    await signOut(secAuth);
    // الأدمن (الجلسة الأساسية) هو اللي بيكتب الـ doc بالدور المطلوب
    await setDoc(doc(db, "users", cred.user.uid), {
      name: input.name,
      email: input.email.trim().toLowerCase(),
      phone: input.phone ?? null,
      image: null,
      role: input.role,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return cred.user.uid;
  } finally {
    await deleteApp(secondary);
  }
}
