// Service worker لإشعارات الطلبات
//
// ملحوظة: الموقع static من غير سيرفر، فمفيش Web Push من السيرفر (الإشعار في الخلفية
// بعد قفل الصفحة مش ممكن). الإشعارات بتشتغل طول ما صفحة الطلبات مفتوحة — حتى لو
// التاب في الخلفية أو الشاشة مقفولة على أندرويد طالما المتصفح مخلّي الصفحة شغالة.
// الصفحة نفسها هي اللي بتعرض الإشعار عن طريق registration.showNotification.

// تفعيل النسخة الجديدة فوراً بدل ما تستنى قفل كل التابات
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/admin/orders";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        const adminClient = clients.find((c) => c.url.includes("/admin"));
        if (adminClient) return adminClient.focus();
        return self.clients.openWindow(url);
      })
  );
});
