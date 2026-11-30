import {
  collection, doc, getDoc, getDocs, updateDoc, deleteDoc, runTransaction,
  query, where, orderBy, limit as qLimit, onSnapshot, serverTimestamp,
  getCountFromServer, getAggregateFromServer, sum,
  type QueryConstraint, type Unsubscribe,
} from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { fromSnap } from "./helpers";
import type { OrderDoc, OrderStatus, IntentType, ProductDoc } from "./types";

const col = () => collection(db, "orders");
const counterRef = () => doc(db, "counters", "orders");

export interface CreateOrderInput {
  productId: string;
  intent: IntentType;
  beneficiaryName: string;
  phone: string;
  quantity: number;
}

/**
 * إنشاء طلب: رقم الطلب بيتاخد من عداد counters/orders جوه transaction
 * والسعر بيتحسب من سعر المنتج في قاعدة البيانات (والـ rules بتتأكد منه)
 */
export async function createOrder(input: CreateOrderInput): Promise<OrderDoc> {
  const qty = Math.max(1, Math.min(100, Math.floor(input.quantity) || 1));
  const user = auth.currentUser;

  // ملحوظة: ما بنقراش الطلب تاني بعد الكتابة — الضيف مش مسموحله يقرأ الطلبات (firestore.rules)
  // فالقراءة كانت بتفشل وتظهر للعميل "فشل" رغم إن الطلب اتسجل → حجز مكرر
  return runTransaction(db, async (tx) => {
    const productSnap = await tx.get(doc(db, "products", input.productId));
    if (!productSnap.exists()) throw new Error("المنتج غير موجود");
    const product = productSnap.data() as ProductDoc;

    const counter = await tx.get(counterRef());
    const next = ((counter.exists() ? counter.data().last : 0) as number) + 1;

    const now = new Date().toISOString();
    const order: OrderDoc = {
      id: String(next),
      orderNumber: next,
      userId: user?.uid ?? null,
      userName: user?.displayName ?? null,
      userEmail: user?.email ?? null,
      productId: input.productId,
      productName: product.name,
      productImage: product.imageUrl ?? null,
      productLocation: product.location ?? null,
      status: "PENDING",
      totalPrice: product.price * qty,
      quantity: qty,
      intent: input.intent,
      beneficiaryName: input.beneficiaryName.trim(),
      phone: input.phone.trim(),
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };

    tx.set(counterRef(), { last: next });
    tx.set(doc(db, "orders", String(next)), {
      orderNumber: next,
      userId: user?.uid ?? null,
      userName: user?.displayName ?? null,
      userEmail: user?.email ?? null,
      productId: input.productId,
      productName: product.name,
      productImage: product.imageUrl ?? null,
      productLocation: product.location ?? null,
      status: "PENDING",
      totalPrice: product.price * qty,
      quantity: qty,
      intent: input.intent,
      beneficiaryName: input.beneficiaryName.trim(),
      phone: input.phone.trim(),
      isArchived: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return order;
  });
}

export interface OrdersQuery {
  archived?: boolean;
  status?: OrderStatus | "all";
  max?: number;
}

function constraints({ archived = false, status = "all", max = 200 }: OrdersQuery): QueryConstraint[] {
  const c: QueryConstraint[] = [where("isArchived", "==", archived)];
  if (status !== "all") c.push(where("status", "==", status));
  c.push(orderBy("orderNumber", "desc"), qLimit(max));
  return c;
}

/** للأدمن/الموظف — تحديث لحظي (الطلبات الجديدة بتظهر لوحدها) */
export function subscribeOrders(
  q: OrdersQuery,
  onData: (orders: OrderDoc[], added: OrderDoc[], isFirst: boolean) => void,
  onError?: (e: Error) => void
): Unsubscribe {
  let first = true;
  return onSnapshot(
    query(col(), ...constraints(q)),
    (snap) => {
      const orders = snap.docs.map((d) => fromSnap<OrderDoc>(d));
      const added = snap
        .docChanges()
        .filter((ch) => ch.type === "added" && !ch.doc.metadata.hasPendingWrites)
        .map((ch) => fromSnap<OrderDoc>(ch.doc));
      onData(orders, first ? [] : added, first);
      first = false;
    },
    (e) => onError?.(e)
  );
}

export async function listOrders(q: OrdersQuery): Promise<OrderDoc[]> {
  const snap = await getDocs(query(col(), ...constraints(q)));
  return snap.docs.map((d) => fromSnap<OrderDoc>(d));
}

/** طلبات المستخدم الحالي (صفحة البروفايل) */
export async function listMyOrders(uid: string): Promise<OrderDoc[]> {
  const snap = await getDocs(query(col(), where("userId", "==", uid), orderBy("orderNumber", "desc"), qLimit(50)));
  return snap.docs.map((d) => fromSnap<OrderDoc>(d));
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  await updateDoc(doc(db, "orders", id), { status, updatedAt: serverTimestamp() });
}

export async function setOrderArchived(id: string, isArchived: boolean) {
  await updateDoc(doc(db, "orders", id), { isArchived, updatedAt: serverTimestamp() });
}

export async function deleteOrder(id: string) {
  await deleteDoc(doc(db, "orders", id));
}

/** إحصائيات بـ aggregation queries — بتكلف قراءة واحدة لكل 1000 طلب بدل قراءة كل طلب */
export async function countOrders(filters: { status?: OrderStatus; intent?: IntentType; productId?: string } = {}) {
  const c: QueryConstraint[] = [];
  if (filters.status) c.push(where("status", "==", filters.status));
  if (filters.intent) c.push(where("intent", "==", filters.intent));
  if (filters.productId) c.push(where("productId", "==", filters.productId));
  const snap = await getCountFromServer(query(col(), ...c));
  return snap.data().count;
}

export async function sumRevenue(filters: { status?: OrderStatus } = {}) {
  const c: QueryConstraint[] = [];
  if (filters.status) c.push(where("status", "==", filters.status));
  const snap = await getAggregateFromServer(query(col(), ...c), { total: sum("totalPrice") });
  return snap.data().total ?? 0;
}
