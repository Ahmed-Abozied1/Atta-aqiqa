// ترقية حساب لأدمن/موظف (أو إرجاعه لمستخدم عادي)
// npx tsx scripts/firebase/set-role.ts <email> <ADMIN|STAFF|USER>
import { queryByField, patchDoc } from "./admin-rest";

async function main() {
  const [email, role = "ADMIN"] = process.argv.slice(2);
  if (!email || !["ADMIN", "STAFF", "USER"].includes(role)) {
    console.error("Usage: npx tsx scripts/firebase/set-role.ts <email> <ADMIN|STAFF|USER>");
    process.exit(1);
  }
  const ids = await queryByField("users", "email", email.trim().toLowerCase());
  if (!ids.length) {
    console.error(`مفيش حساب بالإيميل ${email} — لازم يسجّل على الموقع الأول`);
    process.exit(1);
  }
  await patchDoc(`users/${ids[0]}`, { role, isActive: true, updatedAt: new Date() });
  console.log(`✔ ${email} → ${role}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
