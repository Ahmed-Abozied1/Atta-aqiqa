import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, getDocs, collection, runTransaction, setDoc, serverTimestamp, query, limit } from "firebase/firestore";
import { firebaseConfig } from "../../src/lib/firebase-config";
import { accessToken, PROJECT, patchDoc } from "./admin-rest";

const db = getFirestore(initializeApp(firebaseConfig));
const ok = (m: string) => console.log("✔", m);
const bad = (m: string) => { console.log("✘", m); process.exitCode = 1; };

async function tryOrder(label: string, mutate: (o: any, price: number) => void, expectOk: boolean) {
  const products = await getDocs(query(collection(db, "products"), limit(1)));
  const p = products.docs[0];
  let created: number | null = null;
  try {
    await runTransaction(db, async (tx) => {
      const c = await tx.get(doc(db, "counters", "orders"));
      const next = (c.data()?.last ?? 0) + 1;
      const o: any = { orderNumber: next, userId: null, userName: null, userEmail: null, productId: p.id, productName: p.data().name, productImage: null, productLocation: null,
        status: "PENDING", totalPrice: p.data().price * 2, quantity: 2, intent: "AQEEQA", beneficiaryName: "اختبار النظام", phone: "+201000000000", isArchived: false,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
      mutate(o, p.data().price);
      tx.set(doc(db, "counters", "orders"), { last: next });
      tx.set(doc(db, "orders", String(o.orderNumber)), o);
      created = next;
    });
    expectOk ? ok(label) : bad(label + " (اتقبل وكان المفروض يترفض)");
    return created;
  } catch (e: any) {
    expectOk ? bad(label + " → " + e.code) : ok(label + " (اترفض ✓)");
    return null;
  }
}

async function main() {
  const before = (await getDoc(doc(db, "counters", "orders"))).data()?.last;
  const n = await tryOrder("ضيف يعمل طلب صحيح", () => {}, true);
  await tryOrder("طلب بسعر متلاعب فيه", (o) => { o.totalPrice = 1; }, false);
  await tryOrder("طلب بحالة مكتملة", (o) => { o.status = "COMPLETED"; }, false);
  await tryOrder("طلب برقم مش من العداد", (o) => { o.orderNumber = 99999; }, false);
  try { await getDocs(query(collection(db, "orders"), limit(1))); bad("ضيف قرأ الطلبات"); } catch { ok("ضيف مش قادر يقرأ الطلبات"); }
  try { await getDocs(query(collection(db, "users"), limit(1))); bad("ضيف قرأ المستخدمين"); } catch { ok("ضيف مش قادر يقرأ المستخدمين"); }
  try { await setDoc(doc(db, "products", "hack"), { name: "x", price: 1 }); bad("ضيف عدّل منتج"); } catch { ok("ضيف مش قادر يعدّل المنتجات"); }

  // تنضيف: امسح طلب الاختبار ورجّع العداد
  if (n) {
    const t = await accessToken();
    await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/orders/${n}`, { method: "DELETE", headers: { Authorization: `Bearer ${t}` } });
    await patchDoc("counters/orders", { last: before });
    console.log(`(اتمسح طلب الاختبار #${n} والعداد رجع ${before})`);
  }
  process.exit();
}
main();
