// كتابة مباشرة في Firestore بصلاحية صاحب المشروع (بتتخطى firestore.rules)
// بتستخدم تسجيل دخول أداة Firebase CLI (firebase login) — مفيش مفاتيح سرية في الكود
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

export const PROJECT = "ataa-aqiqa-web";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

let token: string | null = null;
export async function accessToken() {
  if (token) return token;
  const cfg = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".config/configstore/firebase-tools.json"), "utf8"));
  const req = createRequire(import.meta.url);
  const api = req(path.join(process.env.APPDATA ?? "", "npm/node_modules/firebase-tools/lib/api.js"));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: cfg.tokens.refresh_token, client_id: api.clientId(), client_secret: api.clientSecret() }),
  }).then((x) => x.json());
  if (!r.access_token) throw new Error("firebase login مطلوب: " + JSON.stringify(r));
  return (token = r.access_token as string);
}

type V = Record<string, unknown>;
export function toValue(v: unknown): V {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v as V).map(([k, x]) => [k, toValue(x)])) } };
}

/** يكتب لحد 500 doc في commit واحد */
export async function commitDocs(docs: { path: string; data: V }[]) {
  const t = await accessToken();
  for (let i = 0; i < docs.length; i += 400) {
    const writes = docs.slice(i, i + 400).map((d) => ({
      update: { name: `projects/${PROJECT}/databases/(default)/documents/${d.path}`, fields: Object.fromEntries(Object.entries(d.data).map(([k, v]) => [k, toValue(v)])) },
    }));
    const r = await fetch(`${BASE}:commit`, { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ writes }) });
    if (!r.ok) throw new Error(`commit failed ${r.status}: ${await r.text()}`);
  }
}

export async function patchDoc(docPath: string, data: V) {
  const t = await accessToken();
  const mask = Object.keys(data).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join("&");
  const r = await fetch(`${BASE}/${docPath}?${mask}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, toValue(v)])) }),
  });
  if (!r.ok) throw new Error(`patch failed ${r.status}: ${await r.text()}`);
  return r.json();
}

export async function queryByField(collection: string, field: string, value: string) {
  const t = await accessToken();
  const r = await fetch(`${BASE}:runQuery`, {
    method: "POST",
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: toValue(value) } }, limit: 5 } }),
  }).then((x) => x.json());
  return (r as { document?: { name: string } }[]).filter((x) => x.document).map((x) => x.document!.name.split("/").pop()!);
}
