"use client";

import { firebaseConfig } from "./firebase-config";
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";


export const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

// App Check: بيثبت إن الطلبات جاية من موقعنا في متصفح حقيقي مش من سكربت سبام
// (reCAPTCHA غير مرئي — الزائر مش بيشوف أي حاجة).
// سكربت reCAPTCHA تقيل (~1.5MB) فبنحمّله بعد ما الصفحة تفتح وتبقى فاضية، مش قبلها —
// Firestore بيلقط الـ App Check لما يتعمل بعدين. لما نفعّل الـ enforcement لازم نراجع ده
// (القراءات الأولى هتبقى من غير token).
const RECAPTCHA_SITE_KEY = "6LfmuTouAAAAACpTaOID8oCc4QbBvslIuBlRU57X";
if (typeof window !== "undefined") {
  const start = () => {
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY),
        isTokenAutoRefreshEnabled: true,
      });
    } catch {
      // اتعمل قبل كده (hot reload)
    }
  };
  const idle = () =>
    "requestIdleCallback" in window ? window.requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 2000);
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}

export const auth = getAuth(app);

// كاش محلي في المتصفح = قراءات أقل من الحد المجاني (50 ألف/يوم)
function createDb(): Firestore {
  if (typeof window === "undefined") return getFirestore(app);
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    return getFirestore(app);
  }
}

export const db = createDb();

export { firebaseConfig };
