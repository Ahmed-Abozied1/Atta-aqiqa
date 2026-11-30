"use client";

import { useEffect, useState } from "react";
import { AppButton } from "@/components/common/AppButton";
import { Bell, BellRing, Loader2 } from "lucide-react";

// الإشعارات بتظهر من صفحة الطلبات نفسها (registration.showNotification) لما يوصل طلب جديد
// مفيش سيرفر يبعت Web Push، فلازم صفحة الطلبات تفضل مفتوحة (ولو في الخلفية)

function registerSW() {
  // updateViaCache: none = الموبايل يجيب أحدث نسخة من sw.js دايماً
  return navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

type Status = "loading" | "enabled" | "disabled" | "denied" | "unsupported" | "ios-install" | "busy";

function statusFromPermission(): Status {
  if (Notification.permission === "granted") return "enabled";
  if (Notification.permission === "denied") return "denied";
  return "disabled";
}

export function PushNotificationButton() {
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const supported = "serviceWorker" in navigator && "Notification" in window;
    if (!supported) {
      // على الآيفون الإشعارات بتشتغل بس لو الموقع متضاف للشاشة الرئيسية
      setStatus(isIOS() && !isStandalone() ? "ios-install" : "unsupported");
      return;
    }

    registerSW().catch((err) => console.error("SW register failed:", err));
    setStatus(statusFromPermission());

    // لو الإذن اتغير من إعدادات المتصفح نحدّث الزرار
    let permStatus: PermissionStatus | null = null;
    const onChange = () => setStatus(statusFromPermission());
    navigator.permissions
      ?.query({ name: "notifications" as PermissionName })
      .then((p) => {
        permStatus = p;
        p.addEventListener("change", onChange);
      })
      .catch(() => {});
    return () => permStatus?.removeEventListener("change", onChange);
  }, []);

  async function enable() {
    setStatus("busy");
    try {
      await registerSW();
      // طلب إذن الإشعارات صراحةً (مطلوب على الموبايل)
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        alert("الإشعارات مقفولة للموقع. افتح إعدادات المتصفح ← إعدادات الموقع ← الإشعارات واسمح بيها، وبعدين جرّب تاني.");
        setStatus(statusFromPermission());
        return;
      }
      setStatus("enabled");
    } catch (err) {
      console.error("Notification permission failed:", err);
      alert("حصلت مشكلة في تفعيل الإشعارات. جرّب تاني أو تأكد إن الإشعارات مسموحة للموقع.");
      setStatus(statusFromPermission());
    }
  }

  if (status === "unsupported" || status === "loading") return null;

  if (status === "ios-install") {
    return (
      <AppButton
        appVariant="primary"
        className="gap-2"
        onClick={() =>
          alert(
            "على الآيفون: اضغط زرار المشاركة في Safari ← «إضافة إلى الشاشة الرئيسية»، وافتح الموقع من الأيقونة الجديدة، وبعدين فعّل الإشعارات من هنا."
          )
        }
      >
        <Bell className="w-4 h-4" />
        تفعيل إشعارات الطلبات
      </AppButton>
    );
  }

  if (status === "enabled") {
    return (
      <AppButton
        appVariant="secondary"
        className="gap-2"
        onClick={() =>
          alert(
            "الإشعارات شغالة ✅\nخلي صفحة الطلبات مفتوحة (ولو في الخلفية) عشان يوصلك إشعار بكل طلب جديد.\nلإيقافها: إعدادات المتصفح ← إعدادات الموقع ← الإشعارات."
          )
        }
      >
        <BellRing className="w-4 h-4" />
        الإشعارات مفعّلة
      </AppButton>
    );
  }

  return (
    <AppButton
      appVariant="primary"
      onClick={
        status === "denied"
          ? () =>
              alert("الإشعارات مقفولة للموقع. افتح إعدادات المتصفح ← إعدادات الموقع ← الإشعارات واسمح بيها، وبعدين جرّب تاني.")
          : enable
      }
      disabled={status === "busy"}
      className="gap-2"
    >
      {status === "busy" ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <>
          <Bell className="w-4 h-4" />
          تفعيل إشعارات الطلبات
        </>
      )}
    </AppButton>
  );
}
