import { accessToken, PROJECT } from "./admin-rest";
(async () => {
  const t = await accessToken();
  const H = { Authorization: `Bearer ${t}`, "x-goog-user-project": PROJECT };
  for (const d of ["www.ataa-aqiqa.com", "ataa-aqiqa.com"]) {
    const r = await fetch(`https://firebasehosting.googleapis.com/v1beta1/projects/${PROJECT}/sites/${PROJECT}/customDomains/${d}`, { headers: H }).then((x) => x.json());
    console.log("==", d, "hostState:", r.hostState, "ownership:", r.ownershipState, "cert:", r.cert?.state);
    for (const set of r.requiredDnsUpdates?.desired ?? []) for (const rec of set.records ?? []) console.log("  WANT", set.domainName, rec.type, rec.rdata, rec.requiredAction ?? "");
    for (const set of r.requiredDnsUpdates?.discovered ?? []) for (const rec of set.records ?? []) console.log("  HAVE", set.domainName, rec.type, rec.rdata);
    for (const ch of r.cert?.verification?.dns?.desired ?? []) for (const rec of ch.records ?? []) console.log("  CERT", ch.domainName, rec.type, rec.rdata);
  }
})();
