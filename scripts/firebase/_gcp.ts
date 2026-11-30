// أداة صغيرة لنداء Google APIs بتوكن firebase login
import { accessToken, PROJECT } from "./admin-rest";
(async () => {
  const [method, url, body] = process.argv.slice(2);
  const t = await accessToken();
  const r = await fetch(url.replace("{P}", PROJECT), { method, headers: { Authorization: `Bearer ${t}`, "x-goog-user-project": PROJECT, "Content-Type": "application/json" }, body: body || undefined });
  console.log(r.status, (await r.text()).slice(0, 1500));
})();
