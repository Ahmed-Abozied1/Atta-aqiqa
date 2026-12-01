// قراءة المنتجات وقت الـ build (للـ SEO والـ sitemap) — بالـ REST API العام، من غير SDK
// القراءة مسموحة للعامة في firestore.rules
import type { ProductDoc } from "./types";

const PROJECT = "ataa-aqiqa-web";
const API_KEY = "AIzaSyD8ohORc2Pcb4RIJs0Qq6kG6_zO5Cqn5WU";

type FsValue = Record<string, unknown>;
function decode(v: FsValue): unknown {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return ((v.arrayValue as { values?: FsValue[] }).values ?? []).map(decode);
  if ("mapValue" in v) return Object.fromEntries(Object.entries((v.mapValue as { fields?: Record<string, FsValue> }).fields ?? {}).map(([k, x]) => [k, decode(x)]));
  return null;
}

let cache: Promise<ProductDoc[]> | null = null;

export function fetchProductsAtBuild(): Promise<ProductDoc[]> {
  cache ??= (async () => {
    try {
      // _ = رقم متغير عشان Next ما يرجعش نسخة متكاشة من build قديم (كان بيرجع روابط صور قديمة)
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/products?pageSize=300&key=${API_KEY}&_=${Date.now()}`);
      if (!r.ok) return [];
      const j = (await r.json()) as { documents?: { name: string; fields: Record<string, FsValue> }[] };
      return (j.documents ?? []).map((d) => ({
        id: d.name.split("/").pop()!,
        ...(Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, decode(v)])) as Omit<ProductDoc, "id">),
      }));
    } catch {
      return [];
    }
  })();
  return cache;
}

export async function fetchProductAtBuild(idOrSlug: string) {
  const all = await fetchProductsAtBuild();
  return all.find((p) => p.id === idOrSlug || p.slug === idOrSlug) ?? null;
}
