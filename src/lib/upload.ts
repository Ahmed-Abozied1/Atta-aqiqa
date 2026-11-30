"use client";

// رفع الصور على Cloudinary (unsigned upload) — من غير سيرفر خالص
// المطلوب في .env:
//   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
//   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET  (preset نوعه Unsigned من إعدادات Cloudinary)

// مش أسرار — الـ preset Unsigned ومحصور في فولدر ataa
const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "dlf0tljjj";
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "ataa_products";

const MAX_WIDTH = 1600;
const QUALITY = 0.85;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("الملف ده مش صورة صالحة"));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, QUALITY));
}

/** تصغير وضغط الصورة في المتصفح قبل الرفع (أقصى عرض 1600px) — لو فشل بنرفع الأصلية */
async function compressImage(file: File): Promise<Blob> {
  // GIF/SVG مش بنلمسهم (الحركة/الـ vector هتضيع)
  if (!file.type.startsWith("image/") || /gif|svg/i.test(file.type)) return file;
  try {
    const img = await loadImage(file);
    const scale = Math.min(1, MAX_WIDTH / img.naturalWidth);
    const width = Math.round(img.naturalWidth * scale);
    const height = Math.round(img.naturalHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // خلفية بيضا عشان الصور الشفافة ما تبقاش سودا في JPEG
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const blob = (await canvasToBlob(canvas, "image/webp")) ?? (await canvasToBlob(canvas, "image/jpeg"));
    if (!blob) return file;
    // لو الضغط كبّر الملف (صورة صغيرة أصلاً) نرفع الأصلية
    return blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** يرفع صورة ويرجّع الرابط (secure_url) */
export async function uploadImage(file: File): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error("رفع الصور مش متظبط لسه (Cloudinary)");
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("الملف ده مش صورة");
  }

  const blob = await compressImage(file);

  const form = new FormData();
  form.append("file", blob, file.name);
  form.append("upload_preset", UPLOAD_PRESET);
  form.append("folder", "ataa");

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: "POST",
    body: form,
  });
  const json = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !json.secure_url) {
    throw new Error(json.error?.message ? `فشل رفع الصورة: ${json.error.message}` : "فشل رفع الصورة");
  }
  return json.secure_url;
}
