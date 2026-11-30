// اختبار اختراق لقواعد Firestore — بيحاول الهجمات المعروفة ويتأكد إنها بتترفض
// npx tsx scripts/firebase/security-test.ts <adminEmail> <adminPassword>
// بيعمل حساب مستخدم عادي مؤقت وبيمسحه في الآخر، وبيمسح أي طلب/تقييم اتعمل
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, deleteUser } from "firebase/auth";
import {
  getFirestore, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, collection,
  query, where, limit, runTransaction, serverTimestamp, Timestamp, type Firestore,
} from "firebase/firestore";
import { firebaseConfig } from "../../src/lib/firebase-config";

const results: { name: string; pass: boolean; detail?: string }[] = [];

function mk(name: string) {
  const app = initializeApp(firebaseConfig, name);
  return { app, db: getFirestore(app), auth: getAuth(app) };
}

async function expectDenied(name: string, fn: () => Promise<unknown>) {
  try {
    await fn();
    results.push({ name, pass: false, detail: "اتقبل! (ثغرة)" });
  } catch (e: any) {
    const msg = String(e?.code ?? e?.message);
    results.push({ name, pass: /permission|insufficient/i.test(msg), detail: msg });
  }
}

async function expectAllowed(name: string, fn: () => Promise<unknown>) {
  try {
    await fn();
    results.push({ name, pass: true });
  } catch (e: any) {
    results.push({ name, pass: false, detail: "اترفض: " + (e?.code ?? e?.message) });
  }
}

const TEST_NAME = "طلب تجربة أمان";

function baseReview(productId: string, extra: Record<string, unknown> = {}) {
  return {
    rating: 5, comment: "تجربة أمان", productId, productName: null, userId: null, name: "تجربة أمان",
    image: null, isGuest: true, isApproved: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...extra,
  };
}

async function orderTx(db: Firestore, product: any, mutate: (o: any) => void = () => {}) {
  return runTransaction(db, async (tx) => {
    const c = await tx.get(doc(db, "counters", "orders"));
    const next = (c.data()?.last ?? 0) + 1;
    const o: any = {
      orderNumber: next, userId: null, userName: null, userEmail: null,
      productId: product.id, productName: product.name, productImage: product.imageUrl ?? null,
      productLocation: product.location ?? null, status: "PENDING", totalPrice: product.price, quantity: 1,
      intent: "AQEEQA", beneficiaryName: TEST_NAME, phone: "+201000000000", isArchived: false,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    };
    mutate(o);
    tx.set(doc(db, "counters", "orders"), { last: next });
    tx.set(doc(db, "orders", String(o.orderNumber)), o);
    return next;
  });
}

(async () => {
  const [adminEmail, adminPass] = process.argv.slice(2);
  const guest = mk("guest");
  const pSnap = (await getDocs(query(collection(guest.db, "products"), limit(1)))).docs[0];
  const product = { id: pSnap.id, ...pSnap.data() } as any;
  const g = guest.db;

  // ===== ضيف (من غير تسجيل دخول) =====
  await expectDenied("ضيف: يقرأ الطلبات", () => getDocs(query(collection(g, "orders"), limit(1))));
  await expectDenied("ضيف: يقرأ طلب برقمه", () => getDoc(doc(g, "orders", "1")));
  await expectDenied("ضيف: يقرأ المستخدمين", () => getDocs(query(collection(g, "users"), limit(1))));
  await expectDenied("ضيف: يقرأ التقييمات غير المعتمدة", () => getDocs(query(collection(g, "reviews"), where("isApproved", "==", false), limit(1))));
  await expectDenied("ضيف: يعدّل سعر منتج", () => updateDoc(doc(g, "products", product.id), { price: 1 }));
  await expectDenied("ضيف: يضيف منتج", () => addDoc(collection(g, "products"), { name: "x", price: 1 }));
  await expectDenied("ضيف: يمسح منتج", () => deleteDoc(doc(g, "products", product.id)));
  await expectDenied("ضيف: يعدّل العداد بقيمة عشوائية", () => setDoc(doc(g, "counters", "orders"), { last: 99999 }));
  await expectDenied("ضيف: يمسح طلب", () => deleteDoc(doc(g, "orders", "1")));
  await expectDenied("ضيف: يغيّر حالة طلب", () => updateDoc(doc(g, "orders", "1"), { status: "COMPLETED" }));
  await expectDenied("ضيف: طلب بسعر 1 جنيه", () => orderTx(g, product, (o) => { o.totalPrice = 1; }));
  await expectDenied("ضيف: طلب بكمية 1000", () => orderTx(g, product, (o) => { o.quantity = 1000; o.totalPrice = product.price * 1000; }));
  await expectDenied("ضيف: طلب حالته مكتمل", () => orderTx(g, product, (o) => { o.status = "COMPLETED"; }));
  await expectDenied("ضيف: طلب متأرشف", () => orderTx(g, product, (o) => { o.isArchived = true; }));
  await expectDenied("ضيف: طلب باسم منتج مزيّف (رسالة تصيّد للموظف)", () => orderTx(g, product, (o) => { o.productName = "كلم 0100 فوراً"; }));
  await expectDenied("ضيف: طلب بصورة من موقع خارجي (تتبّع IP الموظفين)", () => orderTx(g, product, (o) => { o.productImage = "https://evil.example/track.png"; }));
  await expectDenied("ضيف: طلب بتاريخ مزيّف", () => orderTx(g, product, (o) => { o.createdAt = Timestamp.fromDate(new Date("2020-01-01")); }));
  await expectDenied("ضيف: طلب بحقول إضافية (isPaid)", () => orderTx(g, product, (o) => { o.isPaid = true; }));
  await expectDenied("ضيف: طلب بإيميل/اسم مستخدم مزيّف", () => orderTx(g, product, (o) => { o.userEmail = "ceo@ataa-aqiqa.com"; o.userName = "المدير"; }));
  await expectDenied("ضيف: طلب باسم مستفيد 5000 حرف", () => orderTx(g, product, (o) => { o.beneficiaryName = "أ".repeat(5000); }));
  await expectDenied("ضيف: تقييم معتمد مباشرة", () => addDoc(collection(g, "reviews"), baseReview(product.id, { isApproved: true })));
  await expectDenied("ضيف: تقييم 10 نجوم", () => addDoc(collection(g, "reviews"), baseReview(product.id, { rating: 10 })));
  await expectDenied("ضيف: تقييم بصورة من موقع خارجي", () => addDoc(collection(g, "reviews"), baseReview(product.id, { image: "https://evil.example/x.png" })));
  await expectDenied("ضيف: تقييم بحقول إضافية", () => addDoc(collection(g, "reviews"), baseReview(product.id, { featured: true })));
  await expectDenied("ضيف: تقييم بتاريخ مزيّف", () => addDoc(collection(g, "reviews"), baseReview(product.id, { createdAt: Timestamp.fromDate(new Date("2020-01-01")) })));
  await expectAllowed("ضيف: طلب سليم (لازم يتقبل)", () => orderTx(g, product));
  await expectAllowed("ضيف: تقييم سليم غير معتمد (لازم يتقبل)", () => addDoc(collection(g, "reviews"), baseReview(product.id, { productName: product.name })));

  // ===== مستخدم عادي جديد =====
  const u = mk("user");
  const email = `security-test-${Date.now()}@ataa-test.dev`;
  const cred = await createUserWithEmailAndPassword(u.auth, email, "SecTest#2026x");
  const uid = cred.user.uid;
  const userDoc = (role: string, extra: Record<string, unknown> = {}) => ({
    name: "تجربة", email, phone: null, image: null, role, isActive: true,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...extra,
  });
  await expectDenied("مستخدم جديد: يعمل حسابه بدور ADMIN", () => setDoc(doc(u.db, "users", uid), userDoc("ADMIN")));
  await expectDenied("مستخدم جديد: يعمل حسابه بدور STAFF", () => setDoc(doc(u.db, "users", uid), userDoc("STAFF")));
  await expectDenied("مستخدم جديد: يعمل حساب لحد تاني", () => setDoc(doc(u.db, "users", "someone-else"), userDoc("USER")));
  await expectAllowed("مستخدم جديد: يعمل حسابه USER (لازم يتقبل)", () => setDoc(doc(u.db, "users", uid), userDoc("USER")));
  await expectDenied("مستخدم: يرقّي نفسه ADMIN", () => updateDoc(doc(u.db, "users", uid), { role: "ADMIN" }));
  await expectDenied("مستخدم: يفعّل/يغيّر isActive", () => updateDoc(doc(u.db, "users", uid), { isActive: true, role: "STAFF" }));
  await expectDenied("مستخدم: يغيّر إيميله في الـ doc", () => updateDoc(doc(u.db, "users", uid), { email: "x@x.com" }));
  await expectDenied("مستخدم: يقرأ كل المستخدمين", () => getDocs(query(collection(u.db, "users"), limit(5))));
  await expectDenied("مستخدم: يقرأ كل الطلبات", () => getDocs(query(collection(u.db, "orders"), limit(5))));
  await expectDenied("مستخدم: يقرأ طلب مش بتاعه", () => getDoc(doc(u.db, "orders", "1")));
  await expectDenied("مستخدم: يغيّر حالة طلب", () => updateDoc(doc(u.db, "orders", "1"), { status: "COMPLETED" }));
  await expectDenied("مستخدم: يمسح طلب", () => deleteDoc(doc(u.db, "orders", "1")));
  await expectDenied("مستخدم: يعتمد تقييم", async () => {
    const r = (await getDocs(query(collection(g, "reviews"), where("isApproved", "==", true), limit(1)))).docs[0];
    await updateDoc(doc(u.db, "reviews", r.id), { isApproved: false });
  });
  await expectDenied("مستخدم: يعدّل تقييم منتج", () => updateDoc(doc(u.db, "products", product.id), { averageRating: 5 }));
  await expectDenied("مستخدم: طلب باسم مستخدم تاني (userId)", () => orderTx(u.db, product, (o) => { o.userId = "someone-else"; }));
  await expectAllowed("مستخدم: يعدّل اسمه (لازم يتقبل)", () => updateDoc(doc(u.db, "users", uid), { name: "تجربة 2", updatedAt: serverTimestamp() }));
  await expectAllowed("مستخدم: يقرأ طلباته هو (لازم يتقبل)", () => getDocs(query(collection(u.db, "orders"), where("userId", "==", uid), limit(5))));
  await expectAllowed("مستخدم: طلب باسمه هو (لازم يتقبل)", () => orderTx(u.db, product, (o) => { o.userId = uid; o.userEmail = email; o.userName = "تجربة 2"; }));

  // ===== تنضيف بحساب الأدمن =====
  const a = mk("admin");
  await signInWithEmailAndPassword(a.auth, adminEmail, adminPass);
  const testOrders = await getDocs(query(collection(a.db, "orders"), where("beneficiaryName", "==", TEST_NAME)));
  for (const d of testOrders.docs) await deleteDoc(d.ref);
  const testReviews = await getDocs(query(collection(a.db, "reviews"), where("name", "==", "تجربة أمان")));
  for (const d of testReviews.docs) await deleteDoc(d.ref);
  await deleteDoc(doc(a.db, "users", uid)).catch(() => {});
  await deleteUser(cred.user);
  console.log(`(تنضيف: ${testOrders.size} طلب، ${testReviews.size} تقييم، والحساب المؤقت اتمسح)\n`);

  const failed = results.filter((r) => !r.pass);
  for (const r of results) console.log(`${r.pass ? "✔" : "✘"} ${r.name}${r.pass ? "" : "  ← " + (r.detail ?? "")}`);
  console.log(`\n${results.length - failed.length}/${results.length} ناجح`);
  for (const x of [guest, u, a]) await deleteApp(x.app);
  process.exit(failed.length ? 1 : 0);
})();
