// Next 16 static export بيحفظ ملفات الـ RSC في فولدرات (__next.X/__PAGE__.txt)
// بس المتصفح بيطلبها بنقطة (__next.X.__PAGE__.txt) — بنعمل نسخ بالاسم اللي بيتطلب
import fs from "node:fs";
import path from "node:path";

let n = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (!e.isDirectory()) continue;
    if (e.name.startsWith("__next.")) {
      (function flatten(d, prefix) {
        for (const f of fs.readdirSync(d, { withFileTypes: true })) {
          const p = path.join(d, f.name);
          if (f.isDirectory()) flatten(p, `${prefix}.${f.name}`);
          else if (f.name.endsWith(".txt")) {
            const target = path.join(dir, `${prefix}.${f.name}`);
            if (!fs.existsSync(target)) { fs.copyFileSync(p, target); n++; }
          }
        }
      })(full, e.name);
    } else if (e.name !== "_next") walk(full);
  }
}
walk("out");
console.log(`fix-export: ${n} RSC segment files flattened`);
