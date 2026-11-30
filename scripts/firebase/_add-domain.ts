import { accessToken, PROJECT } from "./admin-rest";
(async () => {
const t = await accessToken();
const H = { Authorization: `Bearer ${t}`, "Content-Type": "application/json", "x-goog-user-project": PROJECT };
const base = `https://firebasehosting.googleapis.com/v1beta1/projects/${PROJECT}/sites/${PROJECT}/customDomains`;
for (const d of ["www.ataa-aqiqa.com", "ataa-aqiqa.com"]) {
  const body = d === "ataa-aqiqa.com" ? { redirectTarget: "www.ataa-aqiqa.com" } : {};
  const r = await fetch(`${base}?customDomainId=${d}`, { method: "POST", headers: H, body: JSON.stringify(body) });
  console.log(d, r.status, (await r.text()).slice(0, 200));
}
})();
