// ينقل صور المنتجات من UploadThing (utfs.io) لـ Cloudinary ويحدّث imageUrl في Firestore
// تشغيل: npx tsx scripts/firebase/migrate-images.ts
import { patchDoc, PROJECT } from "./admin-rest";

const CLOUD = "dlf0tljjj";
const PRESET = "ataa_products";
const KEY = "AIzaSyD8ohORc2Pcb4RIJs0Qq6kG6_zO5Cqn5WU";

(async () => {
  const j = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/products?pageSize=300&key=${KEY}`).then((r) => r.json());
  for (const d of j.documents ?? []) {
    const id = d.name.split("/").pop();
    const url: string | undefined = d.fields.imageUrl?.stringValue;
    if (!url || !url.includes("utfs.io")) { console.log("skip", id); continue; }
    const form = new FormData();
    form.append("file", url);
    form.append("upload_preset", PRESET);
    form.append("folder", "ataa");
    const up = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: "POST", body: form }).then((r) => r.json());
    if (!up.secure_url) { console.log("FAILED", id, JSON.stringify(up).slice(0, 200)); continue; }
    await patchDoc(`products/${id}`, { imageUrl: up.secure_url });
    console.log(d.fields.name.stringValue, Math.round(up.bytes / 1024) + "KB", up.width + "x" + up.height, "->", up.secure_url);
  }
})();
