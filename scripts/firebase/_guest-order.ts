import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDocs, collection, runTransaction, serverTimestamp, query, limit } from "firebase/firestore";
import { firebaseConfig } from "../../src/lib/firebase-config";
(async () => {
  const db = getFirestore(initializeApp(firebaseConfig));
  const p = (await getDocs(query(collection(db, "products"), limit(1)))).docs[0];
  const n = await runTransaction(db, async (tx) => {
    const c = await tx.get(doc(db, "counters", "orders"));
    const next = (c.data()?.last ?? 0) + 1;
    tx.set(doc(db, "counters", "orders"), { last: next });
    tx.set(doc(db, "orders", String(next)), { orderNumber: next, userId: null, userName: null, userEmail: null, productId: p.id, productName: p.data().name, productImage: p.data().imageUrl ?? null, productLocation: p.data().location ?? null,
      status: "PENDING", totalPrice: p.data().price, quantity: 1, intent: "AQEEQA", beneficiaryName: "طلب تجربة - امسحه", phone: "+201000000000", isArchived: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    return next;
  });
  console.log("GUEST_ORDER", n);
  process.exit();
})();
