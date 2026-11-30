import {
  collection, doc, getDocs, addDoc, deleteDoc, runTransaction,
  query, where, orderBy, limit, serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { fromSnap } from "./helpers";
import type { ReviewDoc } from "./types";

const col = () => collection(db, "reviews");

/** التقييمات المعتمدة لمنتج */
export async function listProductReviews(productId: string): Promise<ReviewDoc[]> {
  const snap = await getDocs(
    query(col(), where("productId", "==", productId), where("isApproved", "==", true), orderBy("createdAt", "desc"), limit(50))
  );
  return snap.docs.map((d) => fromSnap<ReviewDoc>(d));
}

/** آراء العملاء في الصفحة الرئيسية (4 نجوم فأكتر) */
export async function listTestimonials(max = 10): Promise<ReviewDoc[]> {
  const snap = await getDocs(
    query(col(), where("isApproved", "==", true), where("rating", ">=", 4), orderBy("rating", "desc"), orderBy("createdAt", "desc"), limit(max))
  );
  return snap.docs.map((d) => fromSnap<ReviewDoc>(d));
}

/** كل التقييمات — للأدمن */
export async function listAllReviews(filter: { approved?: boolean } = {}): Promise<ReviewDoc[]> {
  const c = filter.approved === undefined ? [] : [where("isApproved", "==", filter.approved)];
  const snap = await getDocs(query(col(), ...c, orderBy("createdAt", "desc"), limit(500)));
  return snap.docs.map((d) => fromSnap<ReviewDoc>(d));
}

export interface CreateReviewInput {
  productId: string;
  productName?: string | null;
  rating: number;
  comment?: string | null;
  /** للضيف أو لو الأدمن بيضيف تقييم يدوي */
  name?: string;
  image?: string | null;
  /** الأدمن بيقدر يضيف تقييم معتمد مباشرة */
  approved?: boolean;
}

export async function createReview(input: CreateReviewInput): Promise<string> {
  const user = auth.currentUser;
  const rating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const approved = !!input.approved;
  const data = {
    rating,
    comment: input.comment?.trim() || null,
    productId: input.productId,
    productName: input.productName ?? null,
    userId: input.name ? null : user?.uid ?? null,
    name: input.name?.trim() || user?.displayName || "عميل",
    image: input.image ?? (input.name ? null : user?.photoURL ?? null),
    isGuest: !!input.name || !user,
    isApproved: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const ref = await addDoc(col(), data);
  if (approved) await setReviewApproved(ref.id, true);
  return ref.id;
}

/** اعتماد/إلغاء اعتماد تقييم + تحديث متوسط تقييم المنتج في نفس العملية */
export async function setReviewApproved(id: string, approved: boolean) {
  await runTransaction(db, async (tx) => {
    const rRef = doc(db, "reviews", id);
    const r = await tx.get(rRef);
    if (!r.exists()) return;
    const review = r.data() as ReviewDoc;
    if (review.isApproved === approved) return;

    const pRef = doc(db, "products", review.productId);
    const p = await tx.get(pRef);
    tx.update(rRef, { isApproved: approved, updatedAt: serverTimestamp() });
    if (p.exists()) {
      const sign = approved ? 1 : -1;
      const count = Math.max(0, (p.data().reviewsCount ?? 0) + sign);
      const total = Math.max(0, (p.data().ratingSum ?? 0) + sign * review.rating);
      tx.update(pRef, {
        reviewsCount: count,
        ratingSum: total,
        averageRating: count ? Math.round((total / count) * 10) / 10 : 0,
      });
    }
  });
}

export async function deleteReview(id: string) {
  await setReviewApproved(id, false);
  await deleteDoc(doc(db, "reviews", id));
}
