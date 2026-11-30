import { Timestamp, type DocumentSnapshot, type QueryDocumentSnapshot } from "firebase/firestore";

/** يحوّل أي Timestamp جوه الـ doc لـ ISO string عشان الواجهات تفضل زي ما هي */
export function toISO(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === "string") return value;
  return new Date().toISOString(); // serverTimestamp لسه ما اتكتبش (كتابة محلية)
}

export function fromSnap<T extends { id: string }>(
  snap: DocumentSnapshot | QueryDocumentSnapshot
): T {
  const data = snap.data({ serverTimestamps: "estimate" }) ?? {};
  const out: Record<string, unknown> = { id: snap.id };
  for (const [k, v] of Object.entries(data)) {
    out[k] = v instanceof Timestamp ? v.toDate().toISOString() : v;
  }
  if ("createdAt" in out) out.createdAt = toISO(out.createdAt);
  if ("updatedAt" in out) out.updatedAt = toISO(out.updatedAt);
  return out as T;
}
