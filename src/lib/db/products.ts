import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { fromSnap } from "./helpers";
import type { ProductDoc, IntentType, LocationType } from "./types";

const col = () => collection(db, "products");

export async function listProducts(): Promise<ProductDoc[]> {
  const snap = await getDocs(query(col(), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => fromSnap<ProductDoc>(d));
}

/** يقبل الـ id أو الـ slug */
export async function getProduct(idOrSlug: string): Promise<ProductDoc | null> {
  const byId = await getDoc(doc(db, "products", idOrSlug));
  if (byId.exists()) return fromSnap<ProductDoc>(byId);
  const bySlug = await getDocs(query(col(), where("slug", "==", idOrSlug), limit(1)));
  return bySlug.empty ? null : fromSnap<ProductDoc>(bySlug.docs[0]);
}

export async function getRelatedProducts(productId: string, max = 4): Promise<ProductDoc[]> {
  const all = await listProducts();
  return all.filter((p) => p.id !== productId).slice(0, max);
}

export interface ProductInput {
  name: string;
  slug?: string | null;
  description: string;
  price: number;
  location: LocationType;
  beneficiaries: string;
  imageUrl: string | null;
  intents: IntentType[];
}

export async function createProduct(input: ProductInput): Promise<string> {
  const ref = await addDoc(col(), {
    ...input,
    slug: input.slug || null,
    reviewsCount: 0,
    ratingSum: 0,
    averageRating: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<void> {
  await updateDoc(doc(db, "products", id), { ...input, updatedAt: serverTimestamp() });
}

export async function deleteProduct(id: string): Promise<void> {
  await deleteDoc(doc(db, "products", id));
}
