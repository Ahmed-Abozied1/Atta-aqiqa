// يمسح طلبات التجربة (الاسم فيه "طلب تجربة") ويرجّع العداد لآخر طلب حقيقي
import { accessToken, PROJECT, patchDoc } from "./admin-rest";
(async () => {
  const t = await accessToken();
  const H = { Authorization: `Bearer ${t}`, "Content-Type": "application/json" };
  const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
  const rows = await fetch(`${base}:runQuery`, { method: "POST", headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "orders" }], orderBy: [{ field: { fieldPath: "orderNumber" }, direction: "DESCENDING" }], limit: 50 } }) }).then((x) => x.json());
  let realMax = 0;
  for (const r of rows) {
    if (!r.document) continue;
    const f = r.document.fields;
    const num = Number(f.orderNumber.integerValue);
    if ((f.beneficiaryName?.stringValue ?? "").includes("طلب تجربة")) {
      await fetch(`https://firestore.googleapis.com/v1/${r.document.name}`, { method: "DELETE", headers: H });
      console.log("deleted test order #" + num);
    } else realMax = Math.max(realMax, num);
  }
  await patchDoc("counters/orders", { last: realMax });
  console.log("counter.last =", realMax);
})();
